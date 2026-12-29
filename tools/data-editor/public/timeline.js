// Work in the owner's units. Freeze the scale during the drag even if it extends the timeline.
export function snappedStart(value,offsets,targets,radius,min=0,max=Infinity){
    const raw=Math.max(min,Math.min(max,value));
    let start=raw,hit,distance=Infinity;
    for(const offset of offsets){
        for(const target of targets){
            const candidate=target.at-offset;
            const delta=Math.abs(raw-candidate);
            if(candidate>=min&&candidate<=max&&delta<=radius&&delta<distance){
                distance=delta;start=candidate;hit=target;
            }
        }
    }
    return {start,hit};
}

export function dragTime(handle,lane,begin){
    let drag;
    function cancel(){
        if(!drag)return;
        const {reset}=drag;
        drag=null;reset();
    }
    handle.onpointerdown=e=>{
        if(e.button!==0||drag)return;
        const width=lane.getBoundingClientRect().width;
        if(!width)return;
        const edit=begin(e);
        if(!edit)return;
        e.preventDefault();handle.setPointerCapture(e.pointerId);
        drag={...edit,id:e.pointerId,x:e.clientX,unit:edit.scale/width,value:edit.origin};
    };
    handle.onpointermove=e=>{
        if(drag?.id!==e.pointerId)return;
        const {origin,x,unit,targets,offsets,min,max,preview}=drag;
        if(!drag.moved&&Math.abs(e.clientX-x)<2)return;
        drag.moved=true;
        const {start,hit}=snappedStart(Math.round(origin+(e.clientX-x)*unit),offsets,targets,drag.boundariesOnly?Infinity:e.altKey?-1:8*unit,min,max);
        if(drag.boundariesOnly&&!hit)return;
        drag.value=start;preview(start,hit);
    };
    handle.onpointerup=e=>{
        if(drag?.id!==e.pointerId)return;
        const {origin,value,save,reset}=drag;drag=null;
        reset();if(value!==origin)save(value);
    };
    handle.onlostpointercapture=handle.onpointercancel=cancel;
}

export function timePatch(page,key,ms,defaultType){
    if(key==='backgroundDimDelayMs')return {[key]:ms||undefined};
    const [group,prop]=key.split('.');
    if(group==='se'){
        const se=page.se.slice(),sound=se[prop].sound??se[prop];
        se[prop]=ms?{sound,delayMs:ms}:sound;
        return {se};
    }
    if(group==='voiceClips'){
        const voiceClips=page.voiceClips.slice();
        voiceClips[prop]={...voiceClips[prop],delayMs:ms};
        return {voiceClips};
    }
    const fallback=group==='backgroundTransition'&&!page[group]?{type:defaultType}:{};
    return {[group]:{...fallback,[prop??'delayMs']:ms}};
}

// Waveform edits must keep the original end and any nested core in range.
export function voiceStartTargets(segments,range,siblings,min=0){
    const occupied=new Set(siblings.filter(r=>r!==range&&r.end===range.end).map(r=>r.start));
    return segments.filter(s=>s.start>=min&&s.start<range.end&&s.start<=(range.climax?.start??Infinity)&&!occupied.has(s.start))
        .map(s=>({at:s.start}));
}

export function editableTracks(tracks,rows,total,points,pause,commit){
    if(!commit||!total)return;
    const percent=ms=>100*ms/total+'%';
    const show=(r,delta=0)=>{
        const start=r.start+delta,end=r.end+delta;
        r.bar.style.left=percent(start);
        r.row.firstChild.nodeValue=r.label+'　'+start+' – '+end+' ms';
    };
    for(const r of rows){
        if(!r.key){r.row.title='この区間は再生状況から自動で決まります';continue;}
        const group=rows.filter(t=>t.key===r.key),origin=Math.min(...group.map(t=>t.start));
        const {row,key}=r;
        row.classList.add('timing-edit');
        row.title='左右にドラッグして開始を調整。Alt で吸着解除。← → で 1 ms、Shift で 10 ms';
        row.tabIndex=0;
        row.onkeydown=e=>{
            if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.repeat)return;
            e.preventDefault();pause();
            commit(key,Math.max(0,origin+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?10:1)));
        };
        dragTime(row,row,()=>{
            pause();
            const guide=document.createElement('span');
            guide.className='timing-guide';guide.hidden=true;tracks.append(guide);
            const targets=[{at:0,label:'先頭'},...rows.filter(t=>t.key!==key&&!t.derived).flatMap(t=>[
                {at:t.start,label:t.label+' 開始'},{at:t.end,label:t.label+' 終了'}
            ]),...points.filter(p=>p.key!==key)];
            const paint=(ms,hit)=>{
                group.forEach(t=>show(t,ms-origin));
                guide.hidden=!hit;
                if(hit){
                    guide.style.left=percent(hit.at);
                    row.firstChild.nodeValue+='　↔ '+hit.label;
                }
            };
            return {origin,scale:total,offsets:[r.start-origin,r.end-origin],targets,
                preview(ms,hit){
                    group.forEach(t=>t.row.classList.add('timing-active'));
                    paint(ms,hit);
                },
                reset(){
                    paint(origin);guide.remove();
                    group.forEach(t=>t.row.classList.remove('timing-active'));
                },
                save:ms=>commit(key,ms)};
        });
    }
}
