import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Bell, ChevronDown, Heart, MapPin, MessageCircle, Settings, UserRound, CalendarDays, Pause, Save, Shirt, Sparkles, Send, Home, Utensils, ShoppingBag, Trees, Coffee, Building2, Film, Armchair, Moon, Sun, Gift, Smile, HandHeart, MoreHorizontal } from 'lucide-react';
import './styles.css';

type Character = {
  name:string; nickname:string; age:number; origin:string; profession:string; favoriteColor:string; hair:string; eye:string; skin:string; expression:string; outfit:string; personality:Record<string,number>; 
};
type Message={id:number; from:'me'|'her'; text:string; time:string};
type SaveData={character:Character; messages:Message[]; location:string; mood:string; relationships:Record<string,number>; memories:string[]};

const traits=['Liebevoll','Schüchtern','Selbstbewusst','Humorvoll','Frech','Verspielt','Romantisch','Temperamentvoll','Ruhig','Direkt','Introvertiert','Extrovertiert','Eifersüchtig','Unabhängig'];
const locations=[['Wohnzimmer',Home],['Küche',Utensils],['Schlafzimmer',Moon],['Park',Trees],['Café',Coffee],['Stadtzentrum',Building2],['Kino',Film],['Shopping',ShoppingBag]] as const;

const defaultCharacter:Character={name:'Maya',nickname:'Maya',age:24,origin:'Berlin',profession:'Fotografin',favoriteColor:'#f59d9f',hair:'dunkelbraun',eye:'braun',skin:'warm',expression:'lächelnd',outfit:'Alltag',personality:{Liebevoll:82,Schüchtern:35,Selbstbewusst:68,Humorvoll:75,Frech:45,Verspielt:65,Romantisch:88,Temperamentvoll:38,Ruhig:72,Direkt:58,Introvertiert:42,Extrovertiert:71,Eifersüchtig:28,Unabhängig:70}};

function load():SaveData|null{try{return JSON.parse(localStorage.getItem('mg-save')||'null')}catch{return null}}
function save(data:SaveData){localStorage.setItem('mg-save',JSON.stringify(data))}

function Avatar({c,large=false}:{c:Character;large?:boolean}){
  const hair=c.hair==='dunkelbraun'? '#2b1c16':c.hair==='blond'?'#c9a36a':c.hair==='schwarz'?'#16191d':'#803f32';
  return <div className={`avatar ${large?'large':''}`}>
    <div className="portrait-room"><div className="plant">🌿</div><div className="window"></div>
      <div className="person">
        <div className="back-hair"></div><div className="neck"></div>
        <div className="head"><div className="brow left"></div><div className="brow right"></div><div className="eye left"><i></i></div><div className="eye right"><i></i></div><div className="nose"></div><div className={`mouth ${c.expression==='lachend'?'wide':''}`}></div><div className="blush left"></div><div className="blush right"></div></div>
        <div className="hair-front left"></div><div className="hair-front right"></div><div className="body"><div className="shirt">♡</div></div>
      </div>
    </div>
  </div>
}

function CharacterEditor({onDone}:{onDone:(c:Character)=>void}){
  const [c,setC]=useState<Character>(load()?.character||defaultCharacter);
  const [tab,setTab]=useState('Persönlichkeit');
  const set=(k:keyof Character,v:any)=>setC({...c,[k]:v});
  const tabs=['Persönliches','Gesicht','Haare','Körper','Kleidung','Persönlichkeit'];
  return <div className="editor-shell">
    <aside className="editor-sidebar"><div className="brand"><Heart fill="#ed8fa2"/> <b>CHARACTER STUDIO</b></div>
      <div className="steps">{tabs.map((t,i)=><button key={t} className={tab===t?'active':''} onClick={()=>setTab(t)}><span>{i+1}</span>{t}</button>)}</div>
      <button className="back-btn">Zurück zum Menü</button>
    </aside>
    <main className="editor-main">
      <header><div><p>CHARAKTERERSTELLUNG</p><h1>{tab}</h1></div><button className="finish" onClick={()=>onDone(c)}>SPIEL STARTEN <Sparkles size={15}/></button></header>
      <div className="editor-grid">
        <section className="preview-card"><div className="preview-top"><span>LIVE-VORSCHAU</span><div><button>↶</button><button>↷</button></div></div><Avatar c={c} large/><div className="pose-row"><button className="selected">Neutral</button><button>Lächeln</button><button>Lachend</button><button>Traurig</button></div></section>
        <section className="controls-card">
          {tab==='Persönliches'&&<div className="form-grid"><label>Name<input value={c.name} onChange={e=>set('name',e.target.value)}/></label><label>Spitzname<input value={c.nickname} onChange={e=>set('nickname',e.target.value)}/></label><label>Alter<input type="number" min="18" value={c.age} onChange={e=>set('age',Math.max(18,+e.target.value))}/></label><label>Herkunft<input value={c.origin} onChange={e=>set('origin',e.target.value)}/></label><label className="wide">Beruf<input value={c.profession} onChange={e=>set('profession',e.target.value)}/></label><label className="wide">Lieblingsfarbe<div className="color-row">{['#f59d9f','#b6a7d6','#7aa8b8','#b8a37a'].map(x=><button key={x} style={{background:x}} className={c.favoriteColor===x?'picked':''} onClick={()=>set('favoriteColor',x)}/>)}</div></label></div>}
          {tab==='Gesicht'&&<div className="option-grid"><label>Augenfarbe<select value={c.eye} onChange={e=>set('eye',e.target.value)}><option>braun</option><option>grün</option><option>blau</option><option>grau</option></select></label><label>Gesichtsausdruck<select value={c.expression} onChange={e=>set('expression',e.target.value)}><option>lächelnd</option><option>lachend</option><option>nachdenklich</option><option>verliebt</option></select></label><label>Hautton<select value={c.skin} onChange={e=>set('skin',e.target.value)}><option>warm</option><option>hell</option><option>mittel</option><option>dunkel</option></select></label></div>}
          {tab==='Haare'&&<div className="option-grid"><label>Haarfarbe<select value={c.hair} onChange={e=>set('hair',e.target.value)}><option>dunkelbraun</option><option>blond</option><option>schwarz</option><option>kastanie</option></select></label><label>Frisur<select><option>Wellen</option><option>Lang glatt</option><option>Pony</option><option>Zopf</option></select></label></div>}
          {tab==='Körper'&&<div className="option-grid"><label>Körperbau<select><option>Schlank & elegant</option><option>Sportlich</option><option>Kurvig</option></select></label><label>Körpergröße<select><option>170 cm</option><option>165 cm</option><option>175 cm</option><option>180 cm</option></select></label></div>}
          {tab==='Kleidung'&&<div className="outfits"><button onClick={()=>set('outfit','Alltag')} className={c.outfit==='Alltag'?'selected':''}>Alltag<small>Beige Bluse</small></button><button onClick={()=>set('outfit','Elegant')} className={c.outfit==='Elegant'?'selected':''}>Elegant<small>Abendkleid</small></button><button onClick={()=>set('outfit','Sport')} className={c.outfit==='Sport'?'selected':''}>Sport<small>Training</small></button><button onClick={()=>set('outfit','Schlaf')} className={c.outfit==='Schlaf'?'selected':''}>Schlaf<small>Pyjama</small></button></div>}
          {tab==='Persönlichkeit'&&<div className="traits">{traits.map(t=><label key={t}><span>{t}<b>{c.personality[t]}</b></span><input type="range" min="0" max="100" value={c.personality[t]} onChange={e=>setC({...c,personality:{...c.personality,[t]:+e.target.value}})}/></label>)}</div>}
        </section>
      </div>
    </main>
  </div>
}

function MainGame({data,setData}:{data:SaveData,setData:(d:SaveData)=>void}){
  const [tab,setTab]=useState<'chat'|'actions'|'save'>('chat');
  const [text,setText]=useState('');
  const [typing,setTyping]=useState(false);
  const [locationMenu,setLocationMenu]=useState(false);
  const c=data.character;
  const update=(patch:Partial<SaveData>)=>{const next={...data,...patch};setData(next);save(next)};
  const send=(custom?:string)=>{
    const value=(custom||text).trim();if(!value)return;
    const now=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
    const user={id:Date.now(),from:'me' as const,text:value,time:now};
    update({messages:[...data.messages,user],relationships:{...data.relationships,Anziehung:Math.min(100,data.relationships.Anziehung+1)}});setText('');setTyping(true);
    setTimeout(()=>{const low=value.toLowerCase();let reply=''; if(/(tag|hallo|hi)/.test(low))reply=`Du bist heute so präsent, ${data.character.nickname}. Komm doch näher zu mir.`;else if(/(liebe|kiss|küss|flirt)/.test(low))reply='Ich mag, wie offen du das sagst. Lass uns einfach den Moment genießen.';else if(/(essen|koch|hungr)/.test(low))reply='Ich habe Lust auf etwas Leckeres. Vielleicht kochen wir heute zusammen?';else if(/(müd|nacht)/.test(low))reply='Dann sollten wir es ruhig angehen lassen. Ich bleibe gern noch ein bisschen bei dir.';else reply='Ich höre dir zu — und ehrlich gesagt freue ich mich, dass wir gerade miteinander reden.';
      const next={...data,messages:[...data.messages,user,{id:Date.now()+1,from:'her',text:reply,time:new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}],mood:'glücklich'};setData(next);save(next);setTyping(false)},700);
  };
  const action=(title:string)=>{const loc=data.location;const map:any={Umarmen:'Ich lehne mich kurz an dich — genau das hatte ich gebraucht.',Handhalten:'Du verschränkst deine Finger mit meinen. Das fühlt sich ruhig und vertraut an.',Küssen:'Wir bleiben einen Moment ganz nah beieinander.',Kompliment:'Danke dir. Gerade weil du es sagst, fühlt es sich besonders ehrlich an.','Gemeinsam kochen':'Die Küche riecht nach Kräutern und wir lachen über meinen kleinen Kochunfall.','Film ansehen':'Wir kuscheln uns auf das Sofa und suchen einen Film aus.'};const reply=map[title]||'Ich bin dabei. Lass uns daraus einen schönen Moment machen.';const now=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});const next={...data,messages:[...data.messages,{id:Date.now(),from:'her',text:reply,time:now}],relationships:{...data.relationships,Liebe:Math.min(100,data.relationships.Liebe+1),Zuneigung:Math.min(100,data.relationships.Zuneigung+1)},mood:title==='Kompliment'?'verliebt':'glücklich'};setData(next);save(next)};
  return <div className="game">
    <header className="game-header"><div className="game-brand"><Heart fill="#d9798f"/><span>MY GIRLFRIEND</span></div><div className="day"><Sun size={16}/><span>Donnerstag, 18. März</span><b>18:42</b></div><div className="header-actions"><button><CalendarDays size={18}/></button><button><Pause size={18}/></button><button onClick={()=>update({})}><Save size={18}/></button><button><Bell size={18}/></button><button><Settings size={18}/></button></div></header>
    <main className="game-main">
      <section className="scene"><Avatar c={c} large/><div className="location-pill"><MapPin size={14}/><span>{data.location}</span><button onClick={()=>setLocationMenu(!locationMenu)}><ChevronDown size={14}/></button>{locationMenu&&<div className="location-menu">{locations.map(([n,I])=><button key={n} onClick={()=>{update({location:n});setLocationMenu(false)}}><I size={14}/>{n}</button>)}</div>}</div><div className="character-status"><b>{c.name}</b><span><i></i> {data.mood}</span></div></section>
      <aside className="chat-panel"><div className="chat-top"><div><span className="online"></span><b>Chat mit {c.name}</b></div><button><MoreHorizontal/></button></div>
        <div className="messages">{data.messages.map(m=><div key={m.id} className={`message ${m.from}`}><div className="bubble">{m.text}</div><time>{m.time}</time></div>)}{typing&&<div className="message her"><div className="bubble typing"><i></i><i></i><i></i></div></div>}</div>
        <div className="chat-input"><input value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()} placeholder="Schreibe eine Nachricht..."/><button onClick={()=>send()}><Send size={18}/></button></div>
      </aside>
      <aside className="right-tools"><nav><button className={tab==='chat'?'active':''} onClick={()=>setTab('chat')}><MessageCircle/>Chat</button><button className={tab==='actions'?'active':''} onClick={()=>setTab('actions')}><Heart/>Aktionen</button><button className={tab==='save'?'active':''} onClick={()=>setTab('save')}><UserRound/>Beziehung</button></nav>
        {tab==='chat'&&<div class="quick"><p>GESPRÄCHSBEGINN</p><button onClick={()=>send('Wie war dein Tag?')}>Wie war dein Tag?</button><button onClick={()=>send('Hast du Lust auf einen gemeinsamen Ausflug?')}>Gemeinsamer Ausflug?</button><button onClick={()=>send('Ich habe dir etwas zu erzählen.')}>Etwas erzählen</button></div>}
        {tab==='actions'&&<div className="actions"><p>AKTIONEN</p>{['Umarmen','Hand halten','Küssen','Kompliment','Gemeinsam kochen','Film ansehen'].map(a=><button key={a} onClick={()=>action(a)}>{a==='Umarmen'||a==='Hand halten'||a==='Küssen'?<HandHeart/>:a==='Kompliment'?<Smile/>:<Gift/>}<span>{a}</span></button>)}</div>}
        {tab==='save'&&<div className="relationships"><p>BEZIEHUNG</p>{Object.entries(data.relationships).map(([k,v])=><label key={k}><span>{k}<b>{v}</b></span><div><i style={{width:`${v}%`}}></i></div></label>)}</div>}
      </aside>
    </main>
  </div>
}

function App(){const existing=load();const [entered,setEntered]=useState(!!existing);const [data,setData]=useState<SaveData>(existing||{character:defaultCharacter,messages:[{id:1,from:'her',text:'Hey du… Ich freue mich wirklich, dass du da bist. Wie war dein Tag?',time:'18:40'}],location:'Wohnzimmer',mood:'glücklich',relationships:{Liebe:74,Vertrauen:68,Zuneigung:81,'Emotionale Nähe':63,Anziehung:71,Zufriedenheit:76,Respekt:79},memories:['Wir haben uns kennengelernt']});useEffect(()=>{if(entered)save(data)},[entered]);return entered?<MainGame data={data} setData={setData}/>:<CharacterEditor onDone={c=>{const next={...data,character:c};setData(next);save(next);setEntered(true)}}/>}

createRoot(document.getElementById('root')!).render(<App/>);
