const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('modules/lorefy-community.js','utf8');
const scope={};
vm.runInNewContext(source.slice(source.indexOf('  var TEXT_TOKENS ='),source.indexOf('  function knownReaders(')),scope);

test('hashtags finds Arabic and English tags once, lower-cased, at word starts only',()=>{
 assert.deepEqual([...scope.hashtags('#قاتل_الشياطين و #Berserk ثم #berserk')],['قاتل_الشياطين','berserk']);
 assert.deepEqual([...scope.hashtags('a#mid @#x ##twice')],[]);
 assert.deepEqual([...scope.hashtags('#a too short, ok #ab')],['ab']);
 assert.deepEqual([...scope.hashtags('')],[]);
});
