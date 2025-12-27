
const lib = require('jimp');
console.log('Type:', typeof lib);
console.log('Keys:', Object.keys(lib));
console.log('Is Constructor?', typeof lib === 'function');
console.log('Has read?', typeof lib.read === 'function');
