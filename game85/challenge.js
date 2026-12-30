// Independent practice sets. Only the grade ranges and skills follow the public outline.
import {cards,byChar,shuffled,day,kana,variant,variantIds} from './study.js?v=5';

export const kinds={read:'よみ',write:'書きとり',count:'画数',order:'書きじゅん',radical:'部首',ending:'送りがな',opposite:'反対のことば',same:'同じよみ'};
export const courses=[10,9,8,7,6,5];
export const range=level=>cards.filter(c=>c.grade<=11-level);
const pick=a=>a[Math.floor(Math.random()*a.length)];
// Each reading task has two purpose-written near misses. Use words in range only.
const readings=`
一年生 いちねんせい いちねんしょう ひとねんせい
青空 あおぞら あおそら あおくう
雨天 うてん あめてん うそら
王さま おうさま おおさま たまさま
下校 げこう かこう したこう
火山 かざん かさん ひざん
貝がら かいがら かいから みがら
九つ ここのつ きゅうつ ここのっつ
休日 きゅうじつ きゅうにち きゅうひ
空気 くうき そらき くき
見学 けんがく みがく けんかく
人口 じんこう にんこう ひとくち
三つ みっつ さんつ みつつ
四つ よっつ しつ よんつ
七つ ななつ しちつ なっつ
十日 とおか とうか じゅうひ
小学校 しょうがっこう しょうがくこう しょうがこう
森林 しんりん もりりん しんばやし
三人 さんにん さんじん みっにん
正月 しょうがつ せいがつ しょうげつ
先生 せんせい さきせい せんしょう
夕日 ゆうひ ゆひ ゆうにち
千円 せんえん ちえん せんまる
小川 おがわ しょうがわ おがは
大雨 おおあめ おおあま だいあめ
水田 すいでん すいてん みずでん
入学 にゅうがく にゅがく はいがく
百円 ひゃくえん びゃくえん ひゃくまる
六つ むっつ ろくつ むつつ
山道 やまみち やまどう さんみち
音楽 おんがく おんらく おとがく
金魚 きんぎょ きんぎょう きんうお
番犬 ばんけん ばんげん ばんいぬ
毛糸 けいと もういと けし
電車 でんしゃ でんじゃ でんぐるま
岩石 がんせき いわせき がんいし
先週 せんしゅう せんしゅ さきしゅう
遠足 えんそく えんぞく とおそく
中心 ちゅうしん なかしん ちゅしん
土曜日 どようび どよび つちようび
絵本 えほん えぼん かいほん
雨雲 あまぐも あめくも あまくも
教科書 きょうかしょ きょかしょ きょうかしゅ
校歌 こうか こうが がっか
計画 けいかく けいが けかく
一回 いっかい いちかい いちえ
三角 さんかく さんがく さんかど
丸太 まるた まるぶと がんた
強風 きょうふう つよかぜ きょうかぜ
教室 きょうしつ きょしつ きょうじつ
人形 にんぎょう にんけい じんぎょう
午後 ごご ごこう うしろご
交通 こうつう こうずう こうとう
朝市 あさいち あさし ちょういち
図書室 としょしつ ずしょしつ としょじつ
読書 どくしょ よみしょ とくしょ
新聞 しんぶん しんもん しんぷん
親友 しんゆう おやとも しんゆ
昼食 ちゅうしょく ひるしょく ちゅうじき
牛肉 ぎゅうにく ぎゅにく うしにく
開会式 かいかいしき かいあいしき かいかいじき
登山 とざん とうざん とさん
漢字 かんじ かんし かんぢ
出発 しゅっぱつ しゅつはつ しゅっはつ
屋上 おくじょう おくしょう やじょう
家族 かぞく いえぞく かそく
近所 きんじょ きんしょ ちかしょ
言葉 ことば ことは げんよう
物語 ものがたり ものかたり ぶつご
旅行 りょこう りょうこう りょぎょう
黒板 こくばん こくはん くろばん
安心 あんしん やすしん あんじん
図書館 としょかん ずしょかん としょがん
体育 たいいく たいく からだいく
発明 はつめい はっめい はつみょう
全員 ぜんいん ぜいいん ぜんにん
水泳 すいえい すいえ みずえい
駅前 えきまえ えきぜん えきめえ
気温 きおん きうん きおう
海岸 かいがん かいぎし うみがん
電球 でんきゅう でんきゅ でんだま
歩道橋 ほどうきょう ほどうばし ほどうきょ
作曲 さっきょく さくきょく さくきょう
研究 けんきゅう けんきゅ けんぐう
空港 くうこう そらこう くこう
練習 れんしゅう れんしゅ ねりしゅう
体重 たいじゅう たいちょう たいじゅ
宿題 しゅくだい しゅくたい しゅうだい
植物 しょくぶつ しょくもの しょくもつ
自転車 じてんしゃ じでんしゃ じてんじゃ
愛情 あいじょう あいしょう あじょう
印刷 いんさつ いんざつ いんせつ
茨城県 いばらきけん いばらぎけん いはらきけん
栃木県 とちぎけん とちきけん とぎけん
機械 きかい きけい きがい
給食 きゅうしょく きゅしょく きゅうじき
協力 きょうりょく きょりょく きょうりき
競争 きょうそう きょうぞう きょそう
健康 けんこう けんこ けんごう
祝日 しゅくじつ しゅくにち しゅくひ
実験 じっけん じつけん じっげん
松林 まつばやし まつはやし しょうばやし
初雪 はつゆき はじめゆき しょゆき
冷水 れいすい れいずい ひやすい
努力 どりょく どりき どりょっく
目標 もくひょう もくびょう めひょう
飛行機 ひこうき ひこき ひごうき
圧力 あつりょく あつりき あっりょく
衛星 えいせい えせい えいしょう
往復 おうふく おうぷく おふく
価格 かかく かがく かっく
規則 きそく きぞく ぎそく
義務 ぎむ ぎゅむ ぎぶ
逆転 ぎゃくてん ぎゃくでん ぎゃってん
平均 へいきん へいぎん へいくん
金属 きんぞく きんそく かねぞく
酸素 さんそ さんす さんぞ
授業 じゅぎょう じゅうぎょう じゅきょう
税金 ぜいきん せいきん ぜいぎん
貯金 ちょきん ちょうきん ちょぎん
肥料 ひりょう ひりょ ひんりょう
木綿 もめん きめん もくめん
輸出 ゆしゅつ ゆうしゅつ ゆしゅう
宇宙 うちゅう うじゅう うちゅ
延長 えんちょう えんじょう えんちょ
危険 きけん きげん ぎけん
呼吸 こきゅう こきゅ こうきゅう
警察 けいさつ けいざつ けいせつ
劇場 げきじょう げきしょう げきじょ
厳重 げんじゅう げんちょう けんじゅう
裁判 さいばん さいはん ざいばん
雑誌 ざっし ざつし ざっじ
磁石 じしゃく じせき ししゃく
収入 しゅうにゅう しゅにゅう しゅうにゅ
蒸気 じょうき じょき しょうき
心臓 しんぞう しんそう しんぞ
誕生日 たんじょうび たんしょうび たんじょうひ
展覧会 てんらんかい てんかんかい でんらんかい
翌日 よくじつ よくにち よっじつ
`.trim().split('\n').map(line=>{
  const [word,...choices]=line.split(' ');
  const chars=[...word].filter(ch=>byChar[ch]);
  const ch=chars.sort((a,b)=>byChar[b].grade-byChar[a].grade)[0];
  return {ch,word,choices};
});
const opposites=[
  ['浅い','深い','遠い','広い'],['低い','高い','丸い','細い'],['最初','最後','最高','最近'],
  ['成功','失敗','努力','成長'],['貸す','借りる','使う','教える'],['増える','減る','余る','残る'],
  ['許可','禁止','規則','条件'],['賛成','反対','意見','感想'],['原因','結果','理由','予定'],
  ['簡単','複雑','単純','大切'],['危険','安全','注意','安心'],['表','裏','横','底'],
  ['閉める','開ける','止める','下げる'],['縮小','拡大','延長','変化'],

  ['重い','軽い','短い','速い'],['太い','細い','短い','近い'],['長い','短い','細い','近い'],
  ['暑い','寒い','暗い','弱い'],['古い','新しい','楽しい','明るい'],['明るい','暗い','黒い','深い'],
  ['勝つ','負ける','投げる','打つ'],['始まる','終わる','決まる','集まる'],['前','後ろ','右','横'],
  ['遠い','近い','短い','高い'],['弱い','強い','重い','多い'],['売る','買う','使う','送る'],
  ['入る','出る','登る','進む'],['多い','少ない','小さい','軽い'],['上','下','右','中']
];
const endings=[
  ['あさい','浅い','浅さい','浅あい'],['つづく','続く','続づく','続つく'],
  ['えらぶ','選ぶ','選らぶ','選ぶる'],['やける','焼ける','焼る','焼やける'],
  ['けわしい','険しい','険い','険わしい'],['うつす','移す','移つす','移うす'],
  ['ふせぐ','防ぐ','防せぐ','防ふぐ'],['たしかめる','確かめる','確める','確しかめる'],
  ['きびしい','厳しい','厳い','厳びしい'],['あぶない','危ない','危い','危ぶない'],
  ['おぎなう','補う','補なう','補ぎなう'],['みとめる','認める','認る','認とめる'],

  ['かなしい','悲しい','悲い','悲なしい'],['うつくしい','美しい','美い','美くしい'],
  ['みじかい','短い','短かい','短じかい'],['おもい','重い','重もい','重おもい'],
  ['あたらしい','新しい','新らしい','新い'],['たのしい','楽しい','楽い','楽のしい'],
  ['あかるい','明るい','明い','明かるい'],['わるい','悪い','悪るい','悪わるい'],
  ['かるい','軽い','軽るい','軽かるい'],['およぐ','泳ぐ','泳よぐ','泳およぐ'],
  ['あそぶ','遊ぶ','遊そぶ','遊あそぶ'],['しらべる','調べる','調る','調らべる'],
  ['そだてる','育てる','育る','育だてる'],['はしる','走る','走しる','走はしる']
];
// Target character, reading, example and three candidate words (first matches).
const same=[
 ['熱','ねつ','熱心','発熱','熱い','熱さ'],
 ['低','てい','低温','低学年','低い','低さ'],
 ['飛','ひ','飛行','飛行機','飛ぶ','飛ばす'],
 ['冷','れい','冷水','冷気','冷たい','冷やす'],
 ['逆','ぎゃく','逆転','逆風','逆さ','逆らう'],
 ['金','きん','金属','貯金','お金','金物'],
 ['増','ぞう','増加','急増','増える','増やす'],
 ['備','び','準備','備品','備える','備え'],
 ['縮','しゅく','縮小','短縮','縮む','縮める'],
 ['敬','けい','敬語','尊敬','敬う','敬い'],
 ['背','はい','背景','背後','背中','背が高い'],
 ['閉','へい','閉会','開閉','閉じる','閉める'],

 ['生','せい','生活','先生','生きる','生まれる'],
 ['日','にち','日記','毎日','夕日','三日'],
 ['月','がつ','四月','六月','月曜日','月の光'],
 ['水','すい','水泳','水道','水玉','水色'],
 ['火','か','火山','火曜日','火花','花火'],
 ['人','じん','人口','外国人','三人','一人'],
 ['大','だい','大学','大事','大きい','大雨'],
 ['手','しゅ','投手','歌手','手紙','手足'],
 ['山','ざん','登山','火山','山道','山の上'],
 ['学','がく','学年','大学','学び','学ぶ'],
 ['金','きん','金魚','金曜日','お金','金物'],
 ['海','かい','海外','海岸','海の家','青い海'],
 ['空','くう','空気','空港','青空','空の色'],
 ['車','しゃ','電車','自転車','車いす','車の中'],
 ['年','ねん','年中','来年','年上','年下']
];
const radicals='焼灯浅泣漁清法満給続結約械機松梅札健借信低働伝鉄鏡録課試議説選連達折種積移混液減測招授提接検構枝桜織績絶編綿貯講謝許証識造迷快情性洗激潮源派沿樹机棒模縦縮純絹紅納操担探推税燃銅鋼針訳誠誌誕論訪認退遺海活池泳温漢湖港消深注湯波油洋流校村横橋根植柱板様絵細紙線組級終緑練記計語読話詩談調休何作体係仕使住他代倍指持拾打投花草茶荷苦薬葉落算答第笛等箱筆雲雪電家室安寒客宮実守宿定';
// Field-specific lists include the prompt and all distractors when checking grade.
function highest(row){
  return Math.max(0,...[...row.join('')].map(ch=>byChar[ch]?.grade||0));
}
function chooseRow(rows,used,top,index){
  const available=rows.filter(row=>!used.has(row[index][0])&&highest(row)<=top);
  const focus=available.filter(row=>highest(row)===top);
  return pick(focus.length?focus:available);
}


export const banks={readings,opposites,endings,same,radicals};
const plan=['read','read','write','write','count','order'];
function make(type,pool,used,top){
  function choose(xs,gradeFocus=true){
    const ok=xs.filter(x=>!used.has(x.ch));
    const focus=gradeFocus&&ok.filter(x=>byChar[x.ch].grade===top);
    return pick(focus?.length?focus:ok);
  }
  function task(ch,prompt,[answer,...wrong],tip=''){
    used.add(ch);
    return {type,ch,prompt,answer,options:shuffled([answer,...wrong]),tip};
  }
  if(type==='read'){
    const row=choose(readings.filter(r=>byChar[r.ch].grade<=top),used.size===0);
    return task(row.ch,row.word,row.choices);
  }
  if(type==='opposite'||type==='ending'){
    const rows=type==='opposite'?opposites:endings;
    const [prompt,...opts]=chooseRow(rows,used,top,1);
    return task(opts[0][0],prompt,opts,type==='ending'?'「'+opts[0][0]+'」の あとに「'+opts[0].slice(1)+'」を 書くよ。':'「'+prompt+'」と「'+opts[0]+'」は、反対のいみだよ。');
  }
  if(type==='same'){
    const [ch,yomi,prompt,...opts]=chooseRow(same,used,top,0);
    return task(ch,prompt,opts,'どちらも「'+ch+'」を「'+yomi+'」と 読むよ。');
  }
  if(type==='radical'){
    const available=[...radicals].map(ch=>byChar[ch]).filter(c=>c.grade<=top);
    const c=choose(available);
    const parts=[...new Set(available.map(c=>c.name))];
    const others=shuffled(parts.filter(n=>n!==c.name));
    return task(c.ch,c.ch,[c.name,...others.slice(0,2)],'「'+c.glyph+'」が 部首だよ。');
  }
  if(type==='write'){
    const c=variant(choose(pool,used.size%2===0).ch,pick(variantIds));
    const possible=pool.filter(x=>x.ch!==c.ch&&x.reading!==c.reading&&
      !kana(x.on+'・'+x.kun).split('・').some(y=>y.startsWith(c.reading)));
    const near=shuffled(possible).sort((a,b)=>Number(b.name===c.name)-Number(a.name===c.name)||Math.abs(a.n-c.n)-Math.abs(b.n-c.n));
    return {...task(c.ch,c.reading,[c.ch,near[0].ch,pick(near.slice(1,12)).ch]),variant:c.variant};
  }
  const c=choose(pool.filter(x=>x.n>=3&&(type==='count'||x.n<=10)));
  if(type==='order'){
    const steps=shuffled(Array.from({length:c.n},(_,i)=>i+1)).slice(0,3).sort((a,b)=>a-b);
    const unit=top===1?'かくめ':'画目';
    return task(c.ch,c.ch,steps,'いろのついた せんは、'+steps.join('・')+unit+'。いちばん はやいのは '+steps[0]+unit+'だよ。');
  }
  const distract=shuffled([c.n-2,c.n-1,c.n+1,c.n+2]).slice(0,2);
  return task(c.ch,c.ch,[c.n,...distract].map(n=>n+(top===1?'かく':'画')));
}
export function round(level){
  const pool=range(level),used=new Set();
  const types=level<=8?[...plan,'radical','ending','opposite','same']:['read','read',...plan,'write','write'];
  return {level,qs:types.map(type=>make(type,pool,used,11-level)),picks:[],index:0};
}
export const correct=(r,i)=>r.picks[i]===r.qs[i].answer;
export const score=r=>r.picks.filter((_,i)=>correct(r,i)).length;
export function retry(r){
  return {level:r.level,qs:shuffled(r.qs.filter((_,i)=>!correct(r,i))).map(q=>({...q,options:shuffled(q.options)})),index:0,picks:[],retry:true};
}
export function record(state,r,choice,today=day()){
  const i=r.index,q=r.qs[i];
  if(!q||r.picks.length!==i||!(choice===null||q.options.includes(choice)))return false;
  r.picks.push(choice);
  if(r.retry)return true;
  const ex=state.exam;
  if(ex.today?.date!==today)ex.today={date:today,items:[]};
  ex.today.items.push({level:r.level,q,choice});
  if(r.picks.length===r.qs.length){
    ex.best[r.level]=Math.max(score(r),ex.best[r.level]||0);
    ex.last[r.level]=score(r);
  }
  return true;
}

