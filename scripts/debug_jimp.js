
const Jimp = require('jimp');
console.log('Jimp required successfully');
try {
    new Jimp(100, 100, (err, image) => {
        if (err) console.error(err);
        else console.log('Jimp created image');
    });
} catch (e) { console.error(e); }
