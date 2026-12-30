// Node에서 게임 코드를 불러옵니다.
const path = require('path'), root = path.join(__dirname, '..');
for (const f of ['src/core.js', 'src/part.js', 'src/dungeon.js', 'src/maps.js']) require(path.join(root, f));
module.exports = globalThis.TD;
