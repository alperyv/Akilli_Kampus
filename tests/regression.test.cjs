const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'kampus-test-'))
test.after(() => fs.rmSync(process.env.DATA_DIR, {recursive:true, force:true}))
const {trainModel, LATEST_MODEL_PATH} = require('../docker-ai-server/train.cjs')
const {generateForecast, getModelStatus} = require('../docker-ai-server/forecast.cjs')

test('Yetersiz ölçüm geçerli modeli ezmez, eski tahmin yayımlanmaz', () => {
  const records = Array.from({length:72}, (_, i) => ({
    timestamp:new Date(Date.now() - (71-i)*3600000).toISOString(),
    temp:15 + Math.sin(i)
  }))
  const train = rows => trainModel({records:rows,source:'live'})
  assert.equal(train(records.slice(0,47)).promoted,false)
  assert.equal(fs.existsSync(LATEST_MODEL_PATH),false)
  const gap = records.filter((_,i)=>i!==40)
  assert.equal(train(gap).promoted,false)
  assert.equal(train(records).promoted,true)
  const forecast = generateForecast(6)
  assert.equal(forecast.series.temp.length,6)
  assert.ok(Date.parse(forecast.series.temp[0].timestamp)>Date.now())
  assert.equal(train([]).promoted,false)
  assert.equal(getModelStatus().ready,true)
  const model = JSON.parse(fs.readFileSync(LATEST_MODEL_PATH))
  model.models.temp.lastTimestamp = records[0].timestamp
  fs.writeFileSync(LATEST_MODEL_PATH,JSON.stringify(model))
  assert.equal(getModelStatus().ready,false)
  assert.deepEqual(generateForecast().series,{})
  model.models = {}
  fs.writeFileSync(LATEST_MODEL_PATH,JSON.stringify(model))
  assert.equal(generateForecast().ready,false)
})

test('Eğitim uçları oturumsuz veya anahtarsız çağrıları reddeder', async t => {
  const ml = require('../docker-ai-server/server.cjs')
  await new Promise(resolve=>ml.listen(0,'127.0.0.1',resolve))
  t.after(()=>ml.close())
  const app = await require('../api.cjs').start({configPath:path.join(process.env.DATA_DIR,'test.json')})
  t.after(()=>app.server.close())
  const post = async (url,headers={}) => (await fetch(url+'api/ml/retrain',{method:'POST',headers})).status
  const url = 'http://127.0.0.1:'+ml.address().port+'/'
  assert.equal(await post(app.url),401)
  delete process.env.ML_RETRAIN_TOKEN
  assert.equal(await post(url),503)
  process.env.ML_RETRAIN_TOKEN = 'test-only'
  assert.equal(await post(url),401)
  assert.equal(await post(url,{Authorization:'Bearer test-fake'}),401)
})
