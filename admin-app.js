(async function () {
  const loginView = document.getElementById('admin-login-view');
  const dashboard = document.getElementById('admin-dashboard-view');
  const loginForm = document.getElementById('login-form');
  const resetForm = document.getElementById('reset-password-form');
  const errorBox = document.createElement('p');
  errorBox.id = 'admin-auth-message';
  errorBox.setAttribute('role', 'status');
  errorBox.className = 'text-body-md text-brand-red';
  loginForm.appendChild(errorBox);

  let db;
  // Supabase sends recovery links with type=recovery in the URL fragment.
  // Set this before getSession() so a restored recovery session cannot race
  // the auth event and open the product dashboard first.
  let isRecoveryFlow = new URLSearchParams(location.hash.slice(1)).get('type') === 'recovery';
  let categories = [];
  let products = [];
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const say = (message) => { errorBox.textContent = message || ''; };
  const reportError = (error) => { console.error(error); say(error?.message || 'Something went wrong.'); };
  const imageUrl = (path) => path ? db.storage.from('product-images').getPublicUrl(path).data.publicUrl : '';
  const categorySlug = (name) => name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  function showSignedOut(message = '') {
    dashboard.hidden = true;
    loginView.hidden = false;
    say(message);
  }

  function showPasswordRecovery() {
    isRecoveryFlow = true;
    dashboard.hidden = true;
    loginView.hidden = false;
    loginForm.hidden = true;
    resetForm.hidden = false;
    say('Choose a new password for your admin account.');
  }

  async function loadData() {
    const [catResult, productResult, imageResult] = await Promise.all([
      db.from('categories').select('*').order('display_order'),
      db.from('products').select('*').order('display_order'),
      db.from('product_images').select('*').order('display_order')
    ]);
    for (const result of [catResult, productResult, imageResult]) if (result.error) throw result.error;
    categories = catResult.data || [];
    const images = imageResult.data || [];
    products = (productResult.data || []).map((p) => {
      const pics = images.filter((i) => i.product_id === p.id);
      return {...p, category: p.category_id, images: pics.length, thumb: imageUrl(pics[0]?.storage_path)};
    });
    syncCategorySelects(); updateMetrics(); renderProductsTable(); renderCategoriesGrid();
  }

  function updateMetrics() {
    document.getElementById('stat-total-products').textContent = products.length;
    document.getElementById('stat-total-categories').textContent = categories.length;
    document.getElementById('stat-active-products').textContent = products.filter((p) => p.active).length;
  }
  function syncCategorySelects() {
    document.getElementById('admin-category-filter').innerHTML = '<option value="all">All Categories</option>' + categories.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
    document.getElementById('pm-category').innerHTML = categories.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  }
  function renderProductsTable() {
    const tbody = document.getElementById('admin-products-tbody');
    const search = document.getElementById('admin-product-search').value.trim().toLowerCase();
    const filter = document.getElementById('admin-category-filter').value;
    tbody.innerHTML = products.filter(p => (filter === 'all' || p.category_id === filter) && p.name.toLowerCase().includes(search)).map(p => {
      const c = categories.find(x => x.id === p.category_id);
      return `<tr class="hover:bg-surface-container-low/60"><td class="px-gutter-md py-gutter-sm"><div class="flex items-center gap-gutter-sm">${p.thumb ? `<img src="${esc(p.thumb)}" alt="" class="w-11 h-11 rounded-sm object-cover shrink-0">` : '<div class="w-11 h-11 rounded-sm bg-surface-container-low shrink-0"></div>'}<div><div class="font-title text-title-md text-on-surface">${esc(p.name)}</div><div class="text-body-md text-on-surface-variant max-w-xs truncate">${esc(p.description)}</div></div></div></td><td class="px-gutter-md py-gutter-sm text-body-md text-on-surface-variant">${esc(c?.name || '')}</td><td class="px-gutter-md py-gutter-sm font-label text-label-sm text-on-surface-variant">${p.images} files</td><td class="px-gutter-md py-gutter-sm"><button type="button" data-toggle-id="${p.id}" class="toggle-status-btn px-gutter-sm py-gutter-xs rounded-full font-label text-label-md ${p.active ? 'bg-primary-container text-on-primary-container' : 'bg-brand-red-container text-on-brand-red-container'}">${p.active ? 'Active' : 'Inactive'}</button></td><td class="px-gutter-md py-gutter-sm text-right"><div class="inline-flex items-center gap-gutter-xs"><button type="button" data-edit-id="${p.id}" class="edit-product-btn p-gutter-xs rounded-md text-primary hover:bg-primary-container" aria-label="Edit ${esc(p.name)}"><span class="material-symbols-outlined">edit</span></button><button type="button" data-delete-id="${p.id}" class="delete-product-btn p-gutter-xs rounded-md text-brand-red hover:bg-brand-red-container" aria-label="Delete ${esc(p.name)}"><span class="material-symbols-outlined">delete</span></button></div></td></tr>`;
    }).join('') || '<tr><td colspan="5" class="p-6 text-center text-on-surface-variant">No products yet. Add one to publish it.</td></tr>';
    tbody.querySelectorAll('.toggle-status-btn').forEach(b => b.onclick = async () => { try { const p=products.find(x=>x.id===b.dataset.toggleId); const {error}=await db.from('products').update({active:!p.active}).eq('id',p.id); if(error)throw error; await loadData(); } catch(e){reportError(e);} });
    tbody.querySelectorAll('.edit-product-btn').forEach(b => b.onclick = () => openProductModal(b.dataset.editId));
    tbody.querySelectorAll('.delete-product-btn').forEach(b => b.onclick = async () => { if (!confirm('Delete this product and its image records?')) return; try { const {error}=await db.from('products').delete().eq('id',b.dataset.deleteId); if(error)throw error; await loadData(); } catch(e){reportError(e);} });
  }
  function renderCategoriesGrid() {
    const grid = document.getElementById('admin-categories-grid');
    grid.innerHTML = categories.map(c => `<div class="rounded-lg border border-outline-variant/60 p-gutter-md flex items-center justify-between gap-gutter-md bg-surface-container-low"><div class="flex items-center gap-gutter-md">${c.cover_image_path ? `<img src="${esc(imageUrl(c.cover_image_path))}" alt="" class="w-16 h-16 rounded-md object-cover shrink-0">` : '<div class="w-16 h-16 rounded-md bg-surface-container-lowest"></div>'}<div><h3 class="font-title text-title-lg text-primary">${esc(c.name)}</h3><p class="text-body-md text-on-surface-variant">${products.filter(p=>p.category_id===c.id).length} products assigned</p></div></div><div class="flex items-center gap-gutter-xs"><button type="button" data-edit-cat="${c.id}" class="edit-cat-btn p-gutter-xs rounded-md text-primary hover:bg-primary-container" aria-label="Edit ${esc(c.name)}"><span class="material-symbols-outlined">edit</span></button><button type="button" data-delete-cat="${c.id}" class="delete-cat-btn p-gutter-xs rounded-md text-brand-red hover:bg-brand-red-container" aria-label="Delete ${esc(c.name)}"><span class="material-symbols-outlined">delete</span></button></div></div>`).join('') || '<p class="text-on-surface-variant">No categories yet. Add a category first.</p>';
    grid.querySelectorAll('.edit-cat-btn').forEach(b => b.onclick=()=>openCategoryModal(b.dataset.editCat));
    grid.querySelectorAll('.delete-cat-btn').forEach(b => b.onclick=async()=>{if(!confirm('Delete this category? It must not contain products.'))return;try{const {error}=await db.from('categories').delete().eq('id',b.dataset.deleteCat);if(error)throw error;await loadData();}catch(e){reportError(e);}});
  }

  const productModal = document.getElementById('product-modal');
  function openProductModal(id) { const p=id?products.find(x=>x.id===id):null; document.getElementById('product-modal-title').textContent=p?'Edit Product':'Add New Product'; document.getElementById('pm-id').value=p?.id||''; document.getElementById('pm-name').value=p?.name||''; document.getElementById('pm-category').value=p?.category_id||categories[0]?.id||''; document.getElementById('pm-desc').value=p?.description||''; document.getElementById('pm-active').checked=p?.active??true; document.getElementById('pm-images').value=''; productModal.hidden=false; }
  document.getElementById('add-product-btn').onclick=()=>openProductModal();
  ['close-product-modal','cancel-product-modal'].forEach(id=>document.getElementById(id).onclick=()=>productModal.hidden=true);
  document.getElementById('product-form').onsubmit=async(e)=>{e.preventDefault();try{if(!categories.length)throw new Error('Add a category before adding a product.');const id=document.getElementById('pm-id').value;const values={name:document.getElementById('pm-name').value.trim(),category_id:document.getElementById('pm-category').value,description:document.getElementById('pm-desc').value.trim(),active:document.getElementById('pm-active').checked};let productId=id;if(id){const {error}=await db.from('products').update(values).eq('id',id);if(error)throw error;}else{const {data,error}=await db.from('products').insert(values).select('id').single();if(error)throw error;productId=data.id;}const files=[...document.getElementById('pm-images').files];for(const file of files){const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'-');const path=`products/${productId}/${crypto.randomUUID()}-${safe}`;const {error:uploadError}=await db.storage.from('product-images').upload(path,file,{contentType:file.type,upsert:false});if(uploadError)throw uploadError;const {error:rowError}=await db.from('product_images').insert({product_id:productId,storage_path:path,alt_text:values.name});if(rowError)throw rowError;}productModal.hidden=true;await loadData();}catch(err){reportError(err);}};

  const categoryModal=document.getElementById('category-modal');
  function openCategoryModal(id){const c=id?categories.find(x=>x.id===id):null;document.getElementById('category-modal-title').textContent=c?'Edit Category':'Add Category';document.getElementById('cm-id').value=c?.id||'';document.getElementById('cm-name').value=c?.name||'';document.getElementById('cm-image').value='';categoryModal.hidden=false;}
  document.getElementById('add-category-btn').onclick=()=>openCategoryModal();
  ['close-category-modal','cancel-category-modal'].forEach(id=>document.getElementById(id).onclick=()=>categoryModal.hidden=true);
  document.getElementById('category-form').onsubmit=async(e)=>{e.preventDefault();try{const id=document.getElementById('cm-id').value,name=document.getElementById('cm-name').value.trim(),file=document.getElementById('cm-image').files[0];let cover_image_path=categories.find(c=>c.id===id)?.cover_image_path||null;if(file){const path=`categories/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'-')}`;const {error}=await db.storage.from('product-images').upload(path,file,{contentType:file.type});if(error)throw error;cover_image_path=path;}const values={name,slug:categorySlug(name),cover_image_path};const result=id?await db.from('categories').update(values).eq('id',id):await db.from('categories').insert(values);if(result.error)throw result.error;categoryModal.hidden=true;await loadData();}catch(err){reportError(err);}};

  document.querySelectorAll('.admin-tab-btn').forEach(btn=>btn.onclick=()=>{const tab=btn.dataset.tab;document.getElementById('panel-products').hidden=tab!=='products';document.getElementById('panel-categories').hidden=tab!=='categories';document.querySelectorAll('.admin-tab-btn').forEach(b=>b.className=b.dataset.tab===tab?'admin-tab-btn flex-1 lg:flex-initial inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md font-label text-label-lg bg-primary text-on-primary':'admin-tab-btn flex-1 lg:flex-initial inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md font-label text-label-lg text-on-surface hover:bg-surface-container-low');});
  document.getElementById('admin-product-search').oninput=renderProductsTable;
  document.getElementById('admin-category-filter').onchange=renderProductsTable;

  async function verifyAndShow(session) {
    if(!session){showSignedOut();return;}
    const {data,error}=await db.rpc('is_catalog_admin');
    if(error||!data){await db.auth.signOut();showSignedOut(error?.message||'This account is not on the catalogue admin allowlist.');return;}
    document.getElementById('admin-login-view').hidden=true; dashboard.hidden=false;
    document.querySelector('#admin-dashboard-view aside .flex.flex-col.gap-gutter-sm.pt-gutter-md span.text-label-sm').textContent=session.user.email||'Admin';
    try{await loadData();}catch(err){reportError(err);}
  }

  try {
    db=window.createIngreenSupabaseClient();
    if (isRecoveryFlow) showPasswordRecovery();
    db.auth.onAuthStateChange((event,newSession)=>{if(event==='PASSWORD_RECOVERY'){showPasswordRecovery();}else if(!newSession){loginForm.hidden=false;resetForm.hidden=true;showSignedOut();}});
    const {data:{session}}=await db.auth.getSession();
    if(!isRecoveryFlow) await verifyAndShow(session);
  } catch(err){showSignedOut(err.message);}

  loginForm.onsubmit=async(e)=>{e.preventDefault();say('Signing in…');try{if(!db)db=window.createIngreenSupabaseClient();const {data,error}=await db.auth.signInWithPassword({email:document.getElementById('login-email').value.trim(),password:document.getElementById('login-password').value});if(error)throw error;await verifyAndShow(data.session);}catch(err){reportError(err);}};
  document.getElementById('forgot-password-btn').onclick=async()=>{try{if(!db)db=window.createIngreenSupabaseClient();const email=document.getElementById('login-email').value.trim();if(!email)throw new Error('Enter your admin email first.');const redirectTo=new URL('ingreen_exporters_admin_dashboard.html',location.href).toString();const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo});if(error)throw error;say('Password reset email sent. Open the newest link to choose a password.');}catch(err){reportError(err);}};
  resetForm.onsubmit=async(e)=>{e.preventDefault();try{const {error}=await db.auth.updateUser({password:document.getElementById('new-password').value});if(error)throw error;resetForm.hidden=true;loginForm.hidden=false;document.getElementById('new-password').value='';say('Password updated. You can now sign in.');await db.auth.signOut();}catch(err){reportError(err);}};
  document.getElementById('sign-out-btn').onclick=async()=>{if(db)await db.auth.signOut();showSignedOut();};
})();
