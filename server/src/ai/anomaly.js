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

  const severityOrder = { high: 0, medium: 1, low: 2 };
  const flags = [...r1.flags, ...r2.flags, ...r3.flags].sort(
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
  analyzeAnomalies,
};
