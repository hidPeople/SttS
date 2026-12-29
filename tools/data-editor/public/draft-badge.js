let marks=new Set();
function update(b){
    const dirty=b.draftNodes.some(n=>marks.has(n?.start));
    b.classList.toggle('is-draft',dirty);
    if(dirty)b.setAttribute('aria-description','下書きで変更済み');
    else b.removeAttribute('aria-description');
}
export function draftBadge(b,...nodes){
    b.draftNodes=nodes;b.dataset.draftBadge='';
    update(b);return b;
}
export function refreshDraftBadges(values){
    marks=new Set(values);
    for(const b of document.querySelectorAll('[data-draft-badge]'))update(b);
}
