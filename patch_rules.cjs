// Re-checking firestore rules
const fs = require('fs');
const rules = fs.readFileSync('firestore.rules', 'utf8');
if (rules.includes('isValidUser(data)')) {
  console.log('Rules are fine.');
}
