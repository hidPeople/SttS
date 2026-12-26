import {previewDraft,samePreviewValue} from './editor-session.js';

export async function mountStudy(model,{api,registerPreview,notice,renderTabs,navigationButton,load,catalog}){
    const rules=model.studio==='rules', file=model.file;
    const name=rules?'吹き出しルール':'吹き出し配置';
    const main=document.querySelector('main');
    main.classList.add('study-mode');
    const pane=document.createElement('section'),bar=document.createElement('div'),frame=document.createElement('iframe');
    const save=document.createElement('button'),status=document.createElement('span'),info=document.createElement('small');
    pane.id='reaction-study';
    save.textContent='変更を下書きに反映';save.className='primary';save.disabled=true;
    frame.title=name;
    info.textContent=file+' が本体の正本です。上部の適用で、この設定と他の下書きをまとめて書き込みます。';
    bar.append(save,status,info,navigationButton(rules?'配置を調整 →':'← 枠と輪郭',()=>load('src/data/'+(rules?'reactionPlacement':'reactionRules')+'.json')),
        navigationButton('形状・台詞',()=>load('src/data/reactions.ts')));
    pane.append(bar,frame);main.append(pane);
    status.textContent='編集画面を準備中…';
    let original=JSON.parse(model.source),read,dirty=false;
    let missing=[];
    const preview=previewDraft(name,()=>Number(dirty),()=>{
        if(missing.length)throw Error('参照先のない専用枠があります。解除するか、元の台詞と条件を復元してください。');
        return {value:read()};
    },async ({value})=>{
        const result=await api('reaction-draft',{file,previousHash:model.sourceHash,value});
        Object.assign(model,result);
        catalog.files.find(f=>f.file===file).dirty=result.dirty;
        original=JSON.parse(result.source);
        changed();renderTabs();
        notice(result.dirty?'下書きに反映しました。本体への書き込みは上部の適用で行います。':'本体の設定と一致しています。');
    });
    const sync=registerPreview(preview,save);
    function changed(){
        if(!pane.isConnected||!read)return false;
        try{dirty=!samePreviewValue(original,read())}catch{dirty=true}
        status.textContent=dirty?'下書きに未反映':catalog.files.find(f=>f.file===file).dirty?'下書きと一致':'本体と一致';
        sync();return dirty;
    }
    function reportMissing(rows){
        missing=rows;
        const fix=document.createElement('button');
        fix.textContent='参照先のない専用枠 '+rows.length+'件を確認';
        fix.className='danger';
        fix.onclick=()=>{
            const list=rows.map(o=>o.scope+'　'+o.text).join('\n');
            if(!confirm(list+'\n\n一覧の枠指定を解除しますか？ 台詞の本文は変更しません。'))return;
            missing=[];fix.remove();changed();
        };
        bar.prepend(fix);
    }
    frame.reactionStudio={
        applied:JSON.parse(model.base??model.source),initial:structuredClone(original),
        reportMissing,connect(get){read=get;changed()},changed
    };
    try{
        const {url}=await api('reaction-page?file='+encodeURIComponent(file));
        if(!pane.isConnected)return;
        frame.onload=()=>{if(!read)status.textContent='読込に失敗しました。「最新の情報に更新」で再試行してください。'};
        frame.src=url;
    }catch(error){
        if(pane.isConnected){status.textContent='編集画面を開けませんでした';notice(error.message,true)}
    }
}
