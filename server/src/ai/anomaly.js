/**
 * Pure statistical anomaly detection functions for TMS supervision.
 * Produces advisory signals ("review recommended") without concluding wrongdoing.
 */

function computeMeanAndStdDev(values) {
  if (!values || values.length === 0) {
    return { mean: 0, stdDev: 0 };
  }
  const n = values.length;
  const mean = values.reduce((acc, v) => acc + v, 0) / n;
  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / n;
  return { mean, stdDev: Math.sqrt(variance) };
}

/**
 * Rule 1: Vehicle spike detection
 * - 3+ violations in the last 24 hours -> flag (high if >= 5, medium otherwise)
 * - 7-day violation count > fleetMean + 3 * fleetStdDev (requires >= 10 vehicles; otherwise skip and add note)
 */
function detectVehicleSpikes(vehicles, violations, now = new Date()) {
  const flags = [];
  const notes = [];
  const nowMs = now.getTime();
  const ms24h = 24 * 60 * 60 * 1000;
  const ms7d = 7 * 24 * 60 * 60 * 1000;

  const vehicleMap = new Map();
  for (const v of vehicles || []) {
    vehicleMap.set(v.id, v);
  }

  const count24h = new Map();
  const count7d = new Map();
  for (const v of vehicles || []) {
    count24h.set(v.id, 0);
    count7d.set(v.id, 0);
  }

  for (const viol of violations || []) {
    const vid = viol.vehicle_id;
    const createdMs = new Date(viol.created_at).getTime();
    if (Number.isNaN(createdMs)) continue;
    const ageMs = nowMs - createdMs;
    if (ageMs >= 0 && ageMs <= ms24h) {
      count24h.set(vid, (count24h.get(vid) || 0) + 1);
    }
    if (ageMs >= 0 && ageMs <= ms7d) {
      count7d.set(vid, (count7d.get(vid) || 0) + 1);
    }
  }

  // 24h spike check
  for (const [vid, c24] of count24h.entries()) {
    if (c24 >= 3) {
      const veh = vehicleMap.get(vid) || { id: vid, plate_no: `Vehicle #${vid}` };
      flags.push({
        type: 'vehicle_spike_24h',
        severity: c24 >= 5 ? 'high' : 'medium',
        entity: {
          kind: 'vehicle',
          id: veh.id,
          label: veh.plate_no,
        },
        numbers: {
          violationsLast24h: c24,
          threshold: 3,
        },
        explanation: `Vehicle ${veh.plate_no} recorded ${c24} violations in the last 24 hours (threshold: 3). Review recommended. This is a statistical signal, not a finding of wrongdoing.`,
      });
    }
  }

  // 7d fleet standard deviation check
  const totalVehicles = (vehicles || []).length;
  if (totalVehicles < 10) {
    notes.push(
      `Fleet 7-day spike rule skipped: requires at least 10 vehicles (currently ${totalVehicles}).`
    );
  } else {
    const countsArray = (vehicles || []).map((v) => count7d.get(v.id) || 0);
    const { mean, stdDev } = computeMeanAndStdDev(countsArray);
    const threshold = mean + 3 * stdDev;

    for (const veh of vehicles) {
      const c7 = count7d.get(veh.id) || 0;
      if (c7 > threshold && c7 > 0) {
        flags.push({
          type: 'vehicle_spike_7d',
          severity: c7 > mean + 4 * stdDev ? 'high' : 'medium',
          entity: {
            kind: 'vehicle',
            id: veh.id,
            label: veh.plate_no,
          },
          numbers: {
            violationsLast7d: c7,
            fleetMean: Number(mean.toFixed(2)),
            fleetStdDev: Number(stdDev.toFixed(2)),
            threshold: Number(threshold.toFixed(2)),
          },
          explanation: `Vehicle ${veh.plate_no} had ${c7} violations in the last 7 days, exceeding 3 standard deviations above the fleet mean (${mean.toFixed(2)}). Review recommended. This is a statistical signal, not a finding of wrongdoing.`,
        });
      }
    }
  }

  return { flags, notes };
}

/**
 * Rule 2: Officer daily challan outlier detection (last 30 days)
 * - Require at least 14 days of data per officer; otherwise note insufficient data.
 * - Flag days where count > officerMean + 3 * officerStdDev.
 */
function detectOfficerOutliers(officers, challans, now = new Date()) {
  const flags = [];
  const notes = [];
  const nowMs = now.getTime();
  const ms30d = 30 * 24 * 60 * 60 * 1000;

  // Group challans by officerId -> dayKey (YYYY-MM-DD) -> count
  const byOfficer = new Map();
  for (const off of officers || []) {
    byOfficer.set(off.id, { officer: off, dayCounts: new Map() });
  }

  for (const ch of challans || []) {
    const offId = ch.officer_id;
    if (!offId) continue;
    const issuedMs = new Date(ch.issued_at || ch.created_at).getTime();
    if (Number.isNaN(issuedMs)) continue;
    const ageMs = nowMs - issuedMs;
    if (ageMs < 0 || ageMs > ms30d) continue;

    if (!byOfficer.has(offId)) {
      byOfficer.set(offId, {
        officer: { id: offId, name: ch.officer_name || `Officer #${offId}` },
        dayCounts: new Map(),
      });
    }
    const dayKey = new Date(issuedMs).toISOString().slice(0, 10);
    const entry = byOfficer.get(offId);
    entry.dayCounts.set(dayKey, (entry.dayCounts.get(dayKey) || 0) + 1);
  }

  for (const { officer, dayCounts } of byOfficer.values()) {
    if (dayCounts.size < 14) {
      notes.push(
        `Officer ${officer.name || officer.username}: insufficient data (${dayCounts.size} active days in last 30 days; 14 required).`
      );
      continue;
    }

    const dailyValues = Array.from(dayCounts.values());
    const { mean, stdDev } = computeMeanAndStdDev(dailyValues);
    const threshold = mean + 3 * stdDev;

    for (const [day, count] of dayCounts.entries()) {
      if (count > threshold && count > 0) {
        flags.push({
          type: 'officer_outlier',
          severity: count > mean + 4 * stdDev ? 'high' : 'low',
          entity: {
            kind: 'officer',
            id: officer.id,
            label: officer.name || officer.username,
          },
          numbers: {
            date: day,
            challansOnDay: count,
            officerDailyMean: Number(mean.toFixed(2)),
            officerStdDev: Number(stdDev.toFixed(2)),
            threshold: Number(threshold.toFixed(2)),
            daysEvaluated: dayCounts.size,
          },
          explanation: `Officer ${officer.name || officer.username} issued ${count} challans on ${day}, exceeding 3 standard deviations above their 30-day daily mean (${mean.toFixed(2)}). Review recommended. This is a statistical signal, not a finding of wrongdoing.`,
        });
      }
    }
  }

  return { flags, notes };
}

/**
 * Rule 3: Unpaid concentration by zone/location
 * - Flag any zone or location where unpaid challans > 50% of its total challans, when total >= 10.
 */
function detectUnpaidConcentration(challans) {
  const flags = [];
  const notes = [];
  const groupMap = new Map();

  for (const ch of challans || []) {
    const key = (ch.zone || ch.location || 'Unknown').trim() || 'Unknown';
    if (!groupMap.has(key)) {
      groupMap.set(key, { total: 0, unpaid: 0, unpaidAmount: 0 });
    }
    const stat = groupMap.get(key);
    stat.total += 1;
    if (ch.status === 'unpaid') {
      stat.unpaid += 1;
      stat.unpaidAmount += Number(ch.total_amount || 0);
    }
  }

  for (const [zone, stat] of groupMap.entries()) {
    if (stat.total < 10) continue;
    const unpaidPct = (stat.unpaid / stat.total) * 100;
    if (unpaidPct > 50) {
      flags.push({
        type: 'unpaid_concentration',
        severity: unpaidPct >= 75 ? 'high' : 'medium',
        entity: {
          kind: 'zone',
          id: zone,
          label: zone,
        },
        numbers: {
          totalChallans: stat.total,
          unpaidChallans: stat.unpaid,
          unpaidPercent: Number(unpaidPct.toFixed(1)),
          unpaidAmount: stat.unpaidAmount,
        },
        explanation: `${zone} has ${unpaidPct.toFixed(1)}% unpaid challans (${stat.unpaid} of ${stat.total} total). Review recommended. This is a statistical signal, not a finding of wrongdoing.`,
      });
    }
  }

  if (flags.length === 0 && groupMap.size > 0) {
    notes.push(
      'No zone or location exceeded the 50% unpaid concentration threshold (min 10 challans).'
    );
  }

  return { flags, notes };
}

/**
 * Rule 4: AI Smart Risk Signals (works across both small 5-record and large fleets)
 * - High-severity unpaid infractions (Drunk Driving or fine >= ₹2,000 unpaid)
 * - Elevated overall unpaid ratio (> 35% unpaid when total challans >= 3)
 * - Repeat violation pattern (>= 2 violations on same vehicle if not already flagged in 24h)
 */
function detectSmartRiskSignals(vehicles = [], violations = [], challans = [], existingFlags = []) {
  const flags = [];
  const vehicleMap = new Map((vehicles || []).map((v) => [v.id, v]));
  const flaggedVehicleIds = new Set(
    (existingFlags || [])
      .filter((f) => f.entity?.kind === 'vehicle')
      .map((f) => Number(f.entity.id))
  );

  // 4a. High-severity unpaid challans (e.g. Drunk Driving or high fine >= 2000)
  for (const ch of challans || []) {
    const amt = Number(ch.total_amount || 0);
    if (ch.status === 'unpaid' && amt >= 2000) {
      const veh = vehicleMap.get(ch.vehicle_id);
      const label = veh?.plate_no || ch.plate_no || ch.location || `Challan #${ch.id}`;
      flags.push({
        type: 'high_severity_unpaid',
        severity: 'high',
        entity: veh
          ? { kind: 'vehicle', id: veh.id, label: veh.plate_no }
          : { kind: 'zone', id: label, label },
        numbers: {
          unpaidAmount: amt,
          status: 'unpaid',
        },
        explanation: `High-severity unpaid challan of ₹${amt.toLocaleString('en-IN')} detected for ${label}. Review recommended. This is a statistical signal, not a finding of wrongdoing.`,
      });
    }
  }

  // 4b. Fleet-wide unpaid ratio alert when >= 3 challans exist and > 35% remain unpaid
  const totalChallans = (challans || []).length;
  if (totalChallans >= 3) {
    const unpaidList = (challans || []).filter((c) => c.status === 'unpaid');
    const unpaidPct = (unpaidList.length / totalChallans) * 100;
    const unpaidAmount = unpaidList.reduce((acc, c) => acc + Number(c.total_amount || 0), 0);
    if (unpaidPct > 35) {
      flags.push({
        type: 'unpaid_ratio_alert',
        severity: unpaidPct >= 60 ? 'high' : 'medium',
        entity: {
          kind: 'zone',
          id: 'Fleet Collection',
          label: 'Active Fleet Dues',
        },
        numbers: {
          totalChallans,
          unpaidChallans: unpaidList.length,
          unpaidPercent: Number(unpaidPct.toFixed(1)),
          unpaidAmount,
        },
        explanation: `${unpaidPct.toFixed(1)}% of active challans (${unpaidList.length} of ${totalChallans}) are currently unpaid. Review recommended. This is a statistical signal, not a finding of wrongdoing.`,
      });
    }
  }

  // 4c. Repeat offender signal (>= 2 total violations) for vehicles not already flagged by 24h spike
  const countByVehicle = new Map();
  for (const viol of violations || []) {
    countByVehicle.set(viol.vehicle_id, (countByVehicle.get(viol.vehicle_id) || 0) + 1);
  }
  for (const [vid, count] of countByVehicle.entries()) {
    if (count >= 2 && !flaggedVehicleIds.has(Number(vid))) {
      const veh = vehicleMap.get(vid) || { id: vid, plate_no: `Vehicle #${vid}` };
      flags.push({
        type: 'repeat_offender_signal',
        severity: 'low',
        entity: { kind: 'vehicle', id: veh.id, label: veh.plate_no },
        numbers: { totalViolations: count },
        explanation: `Vehicle ${veh.plate_no} has accumulated ${count} violations in the selected period. Review recommended. This is a statistical signal, not a finding of wrongdoing.`,
      });
    }
  }

  return flags;
}

/**
 * Compute an AI Risk Score (0-100) and plain-language recommendation for a single vehicle.
 */
function computeVehicleRiskScore(vehicle, violations = [], challans = [], now = new Date()) {
  const totalViolations = violations.length;
  const unpaidChallans = challans.filter((c) => c.status === 'unpaid');
  const unpaidCount = unpaidChallans.length;
  const unpaidAmount = unpaidChallans.reduce((s, c) => s + Number(c.total_amount || 0), 0);

  const ms24h = 24 * 60 * 60 * 1000;
  const nowMs = now.getTime();
  const recent24h = violations.filter((v) => {
    const t = new Date(v.created_at).getTime();
    return !Number.isNaN(t) && nowMs - t >= 0 && nowMs - t <= ms24h;
  }).length;

  const highSeverityCount = violations.filter((v) =>
    ['Drunk Driving', 'Over Speeding'].includes(v.violation_type)
  ).length;

  let score = 10; // Base baseline for registered vehicle
  score += Math.min(35, totalViolations * 12);
  score += Math.min(25, unpaidCount * 15);
  score += Math.min(20, highSeverityCount * 15);
  score += recent24h >= 2 ? 15 : recent24h === 1 ? 5 : 0;
  score = Math.min(100, Math.max(0, Math.round(score)));

  let level = 'Low';
  if (score >= 75) level = 'Critical';
  else if (score >= 50) level = 'High';
  else if (score >= 25) level = 'Moderate';

  const factors = [];
  if (totalViolations === 0) {
    factors.push('Clean record with zero violations logged.');
  } else {
    factors.push(`${totalViolations} recorded violation(s) on file.`);
  }
  if (recent24h >= 2) {
    factors.push(`${recent24h} violations occurred in the last 24 hours (burst spike).`);
  }
  if (highSeverityCount > 0) {
    factors.push(`${highSeverityCount} high-severity offense(s) (Over Speeding / Drunk Driving).`);
  }
  if (unpaidCount > 0) {
    factors.push(
      `${unpaidCount} unpaid challan(s) totaling ₹${unpaidAmount.toLocaleString('en-IN')}.`
    );
  } else if (totalViolations > 0) {
    factors.push('All issued challans have been settled.');
  }

  let recommendation = 'Standard monitoring; no immediate action required.';
  if (level === 'Critical') {
    recommendation =
      'Flag for immediate field intercept and mandatory settlement of pending high-value dues.';
  } else if (level === 'High') {
    recommendation = 'Prioritize follow-up notice for pending dues and monitor corridor sightings.';
  } else if (level === 'Moderate') {
    recommendation = 'Send automated payment reminder if dues remain open.';
  }

  const explanation =
    totalViolations === 0
      ? `Score ${score}/100 (${level}): No prior citations or open dues recorded.`
      : `Score ${score}/100 (${level}) derived from ${totalViolations} violation(s), ${recent24h} recent 24h incident(s), ${highSeverityCount} serious offense(s), and ${unpaidCount} unpaid challan(s).`;

  return {
    vehicleId: vehicle?.id || null,
    plateNo: vehicle?.plate_no || null,
    score,
    level,
    factors,
    explanation,
    recommendation,
    disclaimer:
      'Administrative risk indicator based on historical enforcement records, not proof of wrongdoing.',
    calculatedAt: now.toISOString(),
    metrics: {
      totalViolations,
      recent24h,
      highSeverityCount,
      unpaidCount,
      unpaidAmount,
    },
  };
}

function analyzeAnomalies({
  vehicles = [],
  violations = [],
  officers = [],
  challans = [],
  now = new Date(),
}) {
  const r1 = detectVehicleSpikes(vehicles, violations, now);
  const r2 = detectOfficerOutliers(officers, challans, now);
  const r3 = detectUnpaidConcentration(challans);
  const baseFlags = [...r1.flags, ...r2.flags, ...r3.flags];
  const r4Flags = detectSmartRiskSignals(vehicles, violations, challans, baseFlags);

  const severityOrder = { high: 0, medium: 1, low: 2 };
  const flags = [...baseFlags, ...r4Flags].sort(
    (a, b) => (severityOrder[a.severity] ?? 3) - (severityOrder[b.severity] ?? 3)
  );
  const notes = [...r1.notes, ...r2.notes, ...r3.notes];

  return {
    generatedAt: now.toISOString(),
    flags,
    notes,
  };
}

module.exports = {
  computeMeanAndStdDev,
  detectVehicleSpikes,
  detectOfficerOutliers,
  detectUnpaidConcentration,
  detectSmartRiskSignals,
  computeVehicleRiskScore,
  analyzeAnomalies,
};
