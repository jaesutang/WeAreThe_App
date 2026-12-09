const fs = require('fs');
let rules = fs.readFileSync('firestore.rules', 'utf8');

const target = `allow update: if (isOwner(userId) && isValidUser(request.resource.data) && \n                        request.resource.data.nickname == resource.data.nickname) ||`;
const replacement = `allow update: if (isOwner(userId) && isValidUser(request.resource.data) && \n                        (!('nickname' in resource.data) || request.resource.data.nickname == resource.data.nickname)) ||`;

rules = rules.replace(target, replacement);

fs.writeFileSync('firestore.rules', rules);
console.log('Patched update rule');
