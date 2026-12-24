(async function () {
  const WHATSAPP_NUMBER = '358415756080';
  const sectionsContainer = document.getElementById('catalogue-sections');
  const emptyState = document.getElementById('catalogue-empty');
  const searchInput = document.getElementById('catalogue-search');
  const productSelect = document.getElementById('q-product');
  let categories = [];
  let products = [];
  let activeCategory = 'all';
  let searchQuery = '';
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function buildWhatsAppUrl(message) { return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`; }
  function createFilterButtons() {
    const list = document.querySelector('[aria-label="Product Categories"]');
    list.innerHTML = `<button type="button" role="tab" aria-selected="true" data-category="all" class="category-filter-btn shrink-0 px-gutter-lg py-gutter-sm rounded-full font-label text-label-lg bg-primary text-on-primary shadow-sm">All Products</button>` + categories.map(c => `<button type="button" role="tab" aria-selected="false" data-category="${esc(c.slug)}" class="category-filter-btn shrink-0 px-gutter-lg py-gutter-sm rounded-full font-label text-label-lg bg-surface-container-low text-on-surface border border-outline-variant/60 hover:bg-primary-container hover:text-on-primary-container">${esc(c.name)}</button>`).join('');
    list.querySelectorAll('.category-filter-btn').forEach(btn => btn.onclick=()=>setActiveCategory(btn.dataset.category));
  }
  function renderCatalogue() {
    sectionsContainer.innerHTML = '';
    let total = 0;
    if (activeCategory === 'all') {
      const visibleProducts = products.filter(p => !searchQuery || p.name.toLowerCase().includes(searchQuery) || p.description.toLowerCase().includes(searchQuery));
      total = visibleProducts.length;
      if (visibleProducts.length) {
        const grid = document.createElement('section');
        grid.className = 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-gutter-lg';
        grid.innerHTML = visibleProducts.map(p => {
          const category = categories.find(cat => cat.slug === p.category);
          const wa = buildWhatsAppUrl(`Hello Ingreen Exporters, I would like to request a wholesale quotation for ${p.name} (Origin: Sri Lanka).`);
          return `<article class="bg-surface-container-lowest rounded-lg shadow-sm border border-outline-variant/50 overflow-hidden flex flex-col"><div class="h-48 bg-surface-container-low overflow-hidden relative">${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" class="w-full h-full object-cover">` : '<div class="w-full h-full flex items-center justify-center text-on-surface-variant">Image coming soon</div>'}<span class="absolute top-3 left-3 px-gutter-sm py-gutter-xs rounded-full bg-primary text-on-primary font-label text-label-md shadow-sm">${esc(category?.name || 'Product')}</span></div><div class="p-gutter-lg flex flex-col flex-1 gap-gutter-sm"><header><h4 class="font-title text-title-lg text-primary">${esc(p.name)}</h4><div class="inline-flex items-center gap-gutter-xs text-label-md text-brand-red"><span class="w-2 h-2 rounded-full bg-brand-red"></span><span>Origin: Sri Lanka</span></div></header><p class="text-body-md text-on-surface-variant flex-1">${esc(p.description)}</p><footer class="pt-gutter-sm"><a href="${esc(wa)}" target="_blank" rel="noopener noreferrer" class="w-full inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary px-gutter-md py-gutter-sm rounded-full font-label text-label-lg"><span class="material-symbols-outlined">chat</span><span>Request Quotation</span></a></footer></div></article>`;
        }).join('');
        sectionsContainer.appendChild(grid);
      }
      emptyState.hidden = total > 0;
      return;
    }
    categories.forEach(cat => {
      if (activeCategory !== 'all' && activeCategory !== cat.slug) return;
      const matching = products.filter(p => p.category === cat.slug && (!searchQuery || p.name.toLowerCase().includes(searchQuery) || p.description.toLowerCase().includes(searchQuery)));
      if (!matching.length) return;
      total += matching.length;
      const section=document.createElement('section');
      section.className=cat.featured?'rounded-xl bg-surface-container-low p-gutter-lg md:p-gutter-xl border-2 border-golden-yellow shadow-sm flex flex-col gap-gutter-lg':'flex flex-col gap-gutter-md';
      const trackId=`track-${cat.slug}`;
      section.innerHTML=`<div class="flex items-end justify-between gap-gutter-md"><div class="flex flex-col gap-gutter-xs"><div class="flex items-center gap-gutter-sm"><h3 class="font-headline text-headline-md text-primary">${esc(cat.name)}</h3>${cat.featured?'<span class="px-gutter-sm py-gutter-xs rounded-full bg-golden-yellow text-on-golden-yellow font-label text-label-md">Main Featured Export</span>':''}</div><p class="text-body-md text-on-surface-variant max-w-prose">${esc(cat.subtitle||'Export quality products from Sri Lanka.')}</p></div><div class="hidden md:flex items-center gap-gutter-sm shrink-0"><button type="button" data-scroll-target="${trackId}" data-dir="-1" aria-label="Scroll left" class="carousel-arrow w-10 h-10 rounded-full bg-surface-container-lowest text-primary border border-outline-variant shadow-sm">‹</button><button type="button" data-scroll-target="${trackId}" data-dir="1" aria-label="Scroll right" class="carousel-arrow w-10 h-10 rounded-full bg-surface-container-lowest text-primary border border-outline-variant shadow-sm">›</button></div></div><div id="${trackId}" class="flex items-stretch gap-gutter-lg overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-gutter-sm">${matching.map(p=>{const wa=buildWhatsAppUrl(`Hello Ingreen Exporters, I would like to request a wholesale quotation for ${p.name} (Origin: Sri Lanka).`);return `<article class="snap-start shrink-0 w-72 sm:w-80 bg-surface-container-lowest rounded-lg shadow-sm border border-outline-variant/50 overflow-hidden flex flex-col"><div class="h-48 bg-surface-container-low overflow-hidden relative">${p.image?`<img src="${esc(p.image)}" alt="${esc(p.name)}" class="w-full h-full object-cover">`:'<div class="w-full h-full flex items-center justify-center text-on-surface-variant">Image coming soon</div>'}${cat.featured?'<span class="absolute top-3 left-3 px-gutter-sm py-gutter-xs rounded-full bg-golden-yellow text-on-golden-yellow font-label text-label-md shadow-sm">Featured</span>':''}</div><div class="p-gutter-lg flex flex-col flex-1 gap-gutter-sm"><header><h4 class="font-title text-title-lg text-primary">${esc(p.name)}</h4><div class="inline-flex items-center gap-gutter-xs text-label-md text-brand-red"><span class="w-2 h-2 rounded-full bg-brand-red"></span><span>Origin: Sri Lanka</span></div></header><p class="text-body-md text-on-surface-variant flex-1">${esc(p.description)}</p><footer class="pt-gutter-sm"><a href="${esc(wa)}" target="_blank" rel="noopener noreferrer" class="w-full inline-flex items-center justify-center gap-gutter-sm bg-primary text-on-primary px-gutter-md py-gutter-sm rounded-full font-label text-label-lg"><span class="material-symbols-outlined">chat</span><span>Request Quotation</span></a></footer></div></article>`}).join('')}</div>`;
      sectionsContainer.appendChild(section);
    });
    emptyState.hidden=total>0;
    sectionsContainer.querySelectorAll('.carousel-arrow').forEach(btn=>btn.onclick=()=>document.getElementById(btn.dataset.scrollTarget)?.scrollBy({left:Number(btn.dataset.dir)*360,behavior:'smooth'}));
  }
  function setActiveCategory(id) {
    activeCategory=id;
    document.querySelectorAll('.category-filter-btn').forEach(btn=>{const on=btn.dataset.category===id;btn.setAttribute('aria-selected',String(on));btn.className=`category-filter-btn shrink-0 px-gutter-lg py-gutter-sm rounded-full font-label text-label-lg ${on?'bg-primary text-on-primary shadow-sm':'bg-surface-container-low text-on-surface border border-outline-variant/60 hover:bg-primary-container hover:text-on-primary-container'}`;});
    renderCatalogue();
  }
  function loadQuoteOptions(){ productSelect.innerHTML='<option value="">Select a product or category</option>'+products.map(p=>`<option value="${esc(p.name)}">${esc(p.name)}</option>`).join(''); }
  searchInput.addEventListener('input',e=>{searchQuery=e.target.value.trim().toLowerCase();renderCatalogue();});
  document.getElementById('reset-filters-btn').onclick=()=>{searchQuery='';searchInput.value='';setActiveCategory('all');};
  document.querySelectorAll('.footer-cat-link').forEach(btn=>btn.addEventListener('click',()=>{setActiveCategory(btn.dataset.footerCat);document.getElementById('products').scrollIntoView({behavior:'smooth'});}));
  const mobileMenuBtn=document.getElementById('mobile-menu-btn'), mobileMenu=document.getElementById('mobile-menu');
  mobileMenuBtn.addEventListener('click',()=>{const open=mobileMenu.hidden;mobileMenu.hidden=!open;mobileMenuBtn.setAttribute('aria-expanded',String(open));});
  document.querySelectorAll('.mobile-nav-link').forEach(link=>link.addEventListener('click',()=>{mobileMenu.hidden=true;mobileMenuBtn.setAttribute('aria-expanded','false');}));
  document.getElementById('quotation-form').addEventListener('submit',e=>{e.preventDefault();const name=document.getElementById('q-name').value.trim(),company=document.getElementById('q-company').value.trim(),email=document.getElementById('q-email').value.trim(),country=document.getElementById('q-country').value.trim(),product=productSelect.value,quantity=document.getElementById('q-quantity').value.trim(),msg=document.getElementById('q-message').value.trim();const formatted=['*New Wholesale Quotation Request — Ingreen Exporters*',`• Full Name: ${name}`,`• Company: ${company}`,`• Email: ${email}`,`• Country: ${country}`,`• Product of Interest: ${product}`,`• Required Quantity: ${quantity}`,msg?`• Additional Notes: ${msg}`:''].filter(Boolean).join('\n');document.getElementById('quotation-preview').textContent=`Opening WhatsApp for ${product} (${quantity}) — ${company}, ${country}.`;document.getElementById('quotation-feedback').hidden=false;window.open(buildWhatsAppUrl(formatted),'_blank','noopener,noreferrer');});

  try {
    const db=window.createIngreenSupabaseClient();
    const [cResult,pResult]=await Promise.all([db.from('categories').select('*').eq('active',true).order('display_order'),db.from('products').select('*, product_images(storage_path, alt_text, display_order)').eq('active',true).order('display_order')]);
    if(cResult.error)throw cResult.error;if(pResult.error)throw pResult.error;
    categories=cResult.data||[];
    const categoryById=new Map(categories.map(c=>[c.id,c]));
    products=(pResult.data||[]).map(p=>{const c=categoryById.get(p.category_id),images=(p.product_images||[]).sort((a,b)=>a.display_order-b.display_order);return {...p,category:c?.slug||'',image:images[0]?db.storage.from('product-images').getPublicUrl(images[0].storage_path).data.publicUrl:''};}).filter(p=>p.category);
    createFilterButtons();loadQuoteOptions();renderCatalogue();
  } catch(error) {
    console.error('Catalogue failed to load:',error);
    sectionsContainer.innerHTML=`<p class="rounded-lg bg-surface-container-low border border-outline-variant/60 p-gutter-lg text-on-surface-variant">${esc(error.message||'Catalogue could not be loaded.')}</p>`;
    emptyState.hidden=true;
  }
})();
