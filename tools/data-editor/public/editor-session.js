// Compare just the small editable value, never the entire file or image.
export function samePreviewValue(a,b) {
    if(Object.is(a,b))return true;
    if(!a || !b || typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
    const keys=Object.keys(a);
    return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&samePreviewValue(a[k],b[k]));
}

// One transient editor per page. count() must be cheap and must not validate
// partially typed values. Serialize/validate only on explicit save or apply.
export function previewDraft(label, count, read, save) {
    return {
        label, count, save,
        pendingDraft: () => count() ? read() : undefined,
        bind(button) {
            const caption=button.textContent;
            let previous;
            const sync=()=>{
                const n=count();
                if(previous===n)return;
                previous=n;
                button.textContent=n ? caption+'（未保存 '+n+'件）' : caption;
                button.disabled=!n;
            };
            sync();
            return sync;
        },
    };
}

export function hasPreviewChanges(preview) {
    return !!(preview?.count ? preview.count() : preview?.pendingDraft?.());
}

export function savePreviewDraft(preview, replace) {
    const edit=preview?.pendingDraft?.();
    if(edit)return (preview.save ?? replace)(edit,edit.value);
}

// Already inside the editor write lock. Wait for the preview revision to be
// persisted, and never apply an older draft if that save fails.
export async function applyEditorDrafts(studio, replace, api, build, retained=[]) {
    const current = !studio?.retained && savePreviewDraft(studio, replace);
    if (current) await current;
    for (const preview of retained) {
        const pending = savePreviewDraft(preview, replace);
        if (pending) await pending;
    }
    return api('apply', { build });
}

/** Read navigation and completed writes share models, never a mutable "active file" request. */
export class EditorSession {
    preview;
    retained = new Set();
    models = new Map();
    revision = 0;
    remember(model) { this.models.set(model.file, model); return model; }
    async read(file, fetchModel) {
        if (this.models.has(file)) return this.models.get(file);
        const result = await fetchModel(file);
        // A save may have completed while this older read was in flight.
        if (!this.models.has(file)) this.remember(result);
        return this.models.get(file);
    }
    navigate() { return ++this.revision; }
    current(revision) { return revision === this.revision; }
}
