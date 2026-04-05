// Calculate profile completion percentage
function calculateProfileCompletion(user) {
  let totalFields = 5;
  let completed = 0;

  if (user.name) completed++;
  if (user.email) completed++;
  if (user.phone) completed++;
  if (user.address) completed++;
  if (user.profileImage) completed++;

  const percentage = Math.round((completed / totalFields) * 100);

  return percentage;
}

module.exports = { calculateProfileCompletion };