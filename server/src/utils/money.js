const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

function formatINR(amount) {
  const num = Number(amount) || 0;
  return inrFormatter.format(num);
}

module.exports = {
  formatINR,
};
