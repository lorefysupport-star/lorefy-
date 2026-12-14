const test=require('node:test'),assert=require('node:assert/strict');
const owner='11111111-1111-4111-8111-111111111111';
test('server transaction policy rejects another account, product, app, environment or purchase type',async()=>{
 const {ownershipRow,productIds,signedInput}=await import('../supabase/functions/decoration-purchases/policy.mjs');
 const tx={bundleId:'com.lorefy.app',environment:'Production',type:'Non-Consumable',productId:productIds[0],appAccountToken:owner,transactionId:'42',originalTransactionId:'42',purchaseDate:Date.now()};
 assert.equal(ownershipRow(tx,owner,'Production').status,'active');
 for(const changes of [{appAccountToken:'other'},{productId:'monthly'},{environment:'Sandbox'},{bundleId:'other.app'},{type:'Consumable'},{purchaseDate:Date.now()+3600000},{transactionId:'garbage'}])assert.throws(()=>ownershipRow({...tx,...changes},owner,'Production'));
 assert.equal(ownershipRow({...tx,revocationDate:Date.now()},owner,'Production').status,'revoked');
 assert.equal(signedInput('a.b.c'),true);assert.equal(signedInput('a.'.repeat(20000)),false);
});
