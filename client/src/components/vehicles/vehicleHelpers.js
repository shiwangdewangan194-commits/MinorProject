export const EMPTY_VEHICLE_FORM = {
  plate_no: '',
  owner_name: '',
  owner_phone: '',
  owner_cnic: '',
  vehicle_type: 'Car',
  vehicle_model: '',
  vehicle_color: '',
};

export function validateVehicleForm(formData) {
  const errors = {};
  if (!formData.plate_no?.trim()) errors.plate_no = 'Plate number is required';
  if (!formData.owner_name?.trim()) errors.owner_name = 'Owner name is required';
  if (!formData.owner_phone?.trim()) errors.owner_phone = 'Phone number is required';
  else if (!/^[6-9]\d{9}$/.test(formData.owner_phone.replace(/\D/g, ''))) {
    errors.owner_phone = 'Phone must be exactly 10 digits starting with 6-9';
  }
  return errors;
}

export function buildVehicleConfirmConfig(vehicle, action) {
  const configs = {
    delete: {
      title: `Delete Vehicle ${vehicle.plate_no}`,
      message: `Are you sure you want to delete vehicle ${vehicle.plate_no} registered to ${vehicle.owner_name}?`,
      severity: 'danger',
      confirmLabel: 'Permanently Delete',
    },
    archive: {
      title: `Archive Vehicle ${vehicle.plate_no}`,
      message: `Archiving hides vehicle ${vehicle.plate_no} from enforcement lists and plate lookups while safely retaining historical violation and challan records.`,
      severity: 'warning',
      confirmLabel: 'Archive Vehicle',
    },
    restore: {
      title: `Restore Vehicle ${vehicle.plate_no}`,
      message: `Restoring returns vehicle ${vehicle.plate_no} to active enforcement status.`,
      severity: 'default',
      confirmLabel: 'Restore to Active',
    },
  };
  return configs[action] || configs.delete;
}
