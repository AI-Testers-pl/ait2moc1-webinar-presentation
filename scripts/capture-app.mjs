// Screens of the real demo app for the slides. The frontend is real; states the slides talk about
// (500, loading, the stateful cart) are produced with the same page.route() mocks as in the course.
// Usage: APP_USER=… APP_PASS=… npm run capture   (Google Chrome, playwright-core from devDependencies)
import {mkdir,writeFile} from 'node:fs/promises';
import {faker} from '@faker-js/faker';
import {chromium,request} from 'playwright-core';

const BASE=process.env.APP_URL||'https://aitesters.byst.re';
const {APP_USER:username,APP_PASS:password,APP_ADMIN_USER:adminUser,APP_ADMIN_PASS:adminPass}=process.env;
if(!username||!password)throw new Error('Set APP_USER and APP_PASS');
const out=new URL('../assets/app/',import.meta.url);
const VIEWPORT={width:1280,height:760};

// Handlers never throw: on any error the request is aborted, never passed on.
const safe=handler=>async route=>{try{await handler(route);}catch{await route.abort().catch(()=>{});}};
function gate(){let release=()=>{};const wait=new Promise(resolve=>{release=resolve;});return {wait,release};}

const laptop={id:1,name:'Mock Laptop',description:'Laptop from the cart spec, price 100.50.',price:100.5,stockQuantity:25,category:'Electronics',
  imageUrl:'/images/mac.png',createdAt:'2026-07-16T03:01:00.000Z',updatedAt:'2026-07-16T03:01:00.000Z'};

// generateProduct() from src/helpers/productsGenerator.ts (S01L02), seeded so the screens repeat.
faker.seed(42);
const CATEGORIES=['Electronics','Computers','Gaming','Home & Kitchen','Books','Wearables','Audio'];
function generateProduct(id,overrides={}){
  const dateInThePast=faker.date.past().toISOString();
  return {id,name:faker.commerce.productName(),description:faker.commerce.productDescription(),price:Number(faker.commerce.price({min:10,max:2500,dec:2})),
    stockQuantity:faker.number.int({min:0,max:200}),category:faker.helpers.arrayElement(CATEGORIES),imageUrl:'/images/iphone.png',createdAt:dateInThePast,updatedAt:dateInThePast,...overrides};
}
const address={street:'12 Mock Street',city:'Warsaw',state:'Mazovia',zipCode:'00123',country:'Poland'};

// The cart mock from src/mocks/cartApi.ts (S04L02), rewritten in plain JS.
async function mockCart(page,products,initialItems=[]){
  const items=initialItems.map(i=>({...i}));
  const priceOf=id=>products.find(p=>p.id===id)?.price??0;
  const cartState=()=>({username,items:items.map(i=>({...i})),
    totalPrice:Number(items.reduce((t,i)=>t+priceOf(i.productId)*i.quantity,0).toFixed(2)),
    totalItems:items.reduce((t,i)=>t+i.quantity,0)});
  await page.route('**/api/v1/cart',safe(route=>{
    if(route.request().method()==='DELETE'){items.length=0;return route.fulfill({status:204,body:''});}
    return route.fulfill({json:cartState()});
  }));
  await page.route('**/api/v1/cart/items',safe(route=>{
    const added=route.request().postDataJSON(),existing=items.find(i=>i.productId===added.productId);
    if(existing)existing.quantity+=added.quantity;else items.push({productId:added.productId,quantity:added.quantity});
    return route.fulfill({json:cartState()});
  }));
}

async function box(page,testId){
  const b=await page.getByTestId(testId).first().boundingBox();
  return b&&{x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height)};
}

const api=await request.newContext({baseURL:BASE});
const signIn=await api.post('/api/v1/users/signin',{data:{username,password}});
if(!signIn.ok())throw new Error('Sign-in failed: '+signIn.status());
const session=await signIn.json();
const auth={headers:{Authorization:'Bearer '+session.token}};
const cartBefore=await (await api.get('/api/v1/cart',auth)).text();

const browser=await chromium.launch({channel:'chrome'});
const context=await browser.newContext({baseURL:BASE,viewport:VIEWPORT,deviceScaleFactor:2,locale:'en-US',timezoneId:'Europe/Warsaw',
  storageState:{cookies:[],origins:[{origin:new URL(BASE).origin,localStorage:[{name:'token',value:session.token},{name:'refreshToken',value:session.refreshToken}]}]}});
await mkdir(out,{recursive:true});
const shots={},alerts={};
async function shoot(page,name,boxes={}){
  await page.mouse.move(VIEWPORT.width-2,VIEWPORT.height-2);
  await page.waitForTimeout(350);
  await page.screenshot({path:new URL(name+'.jpg',out).pathname,type:'jpeg',quality:86});
  shots[name]={file:'assets/app/'+name+'.jpg',url:page.url().replace(BASE,'aitesters.byst.re').replace(/^https?:\/\//,''),boxes};
  console.log('shot',name,page.url());
}

// Products: the real list, then the loading state held by a gate, then 500 after the frontend's retries.
{
  const page=await context.newPage();
  await page.goto('/products');
  await page.getByTestId('product-list').waitFor();
  await shoot(page,'products-list');
  const held=gate();
  await page.route('**/api/v1/products',safe(async route=>{await held.wait;await route.fulfill({status:500,json:{message:'Internal Server Error'}});}));
  await page.goto('/products');
  await page.getByText('Loading products').first().waitFor();
  await shoot(page,'products-loading');
  held.release();
  await page.unrouteAll({behavior:'ignoreErrors'});
  await page.route('**/api/v1/products',safe(route=>route.fulfill({status:500,json:{message:'Internal Server Error'}})));
  await page.goto('/products');
  await page.getByTestId('products-content').getByTestId('error-message').waitFor({timeout:30_000});
  await page.getByTestId('products-categories-error').waitFor();
  await shoot(page,'products-error',{error:await box(page,'error-message'),cats:await box(page,'products-categories-error'),summary:await box(page,'products-count-summary')});
  await page.close();
}

// Product details and cart, driven by the stateful cart mock.
{
  const page=await context.newPage();
  await mockCart(page,[laptop]);
  await page.route('**/api/v1/products/1',safe(route=>route.fulfill({json:laptop})));
  await page.goto('/products/1');
  await page.getByTestId('product-title').waitFor();
  const detailBoxes={plus:await box(page,'increase-quantity'),add:await box(page,'add-to-cart'),cart:await box(page,'desktop-cart-icon'),qty:await box(page,'quantity-value')};
  await shoot(page,'details-1',detailBoxes);
  await page.getByTestId('increase-quantity').click();
  await page.getByTestId('quantity-value').filter({hasText:'2'}).waitFor().catch(()=>{});
  await shoot(page,'details-2',detailBoxes);
  await page.getByTestId('add-to-cart').click();
  await page.getByTestId('desktop-cart-icon').getByTestId('cart-item-count').getByText('2').waitFor();
  await shoot(page,'details-added',{...detailBoxes,badge:await box(page,'cart-item-count')});
  await page.getByTestId('desktop-cart-icon').click();
  await page.getByTestId('cart-items-list').waitFor();
  await page.waitForTimeout(600);
  const cartBoxes={clear:await box(page,'cart-clear-button'),cart:await box(page,'desktop-cart-icon'),badge:await box(page,'cart-item-count')};
  await shoot(page,'cart-2',cartBoxes);
  page.once('dialog',dialog=>void dialog.accept());
  await page.getByTestId('cart-clear-button').click();
  await page.getByTestId('cart-empty').waitFor();
  await shoot(page,'cart-empty',{cart:await box(page,'desktop-cart-icon')});
  await page.close();
}

// 200 generated products and an empty list: data states from S01L02 and the S01L07 homework.
{
  const page=await context.newPage();
  const many=Array.from({length:200},(_,i)=>generateProduct(i+1));
  await page.route('**/api/v1/products',safe(route=>route.fulfill({json:many})));
  await page.goto('/products');
  await page.getByTestId('product-list').waitFor();
  await shoot(page,'products-200',{summary:await box(page,'products-count-summary')});
  await page.unrouteAll({behavior:'ignoreErrors'});
  await page.route('**/api/v1/products',safe(route=>route.fulfill({json:[]})));
  await page.goto('/products');
  await page.getByTestId('no-products-message').waitFor();
  await shoot(page,'products-empty',{empty:await box(page,'no-products-message'),summary:await box(page,'products-count-summary')});
  await page.close();
}

// 401 on the current user: the app sends the user to /login (S03L04). It also drops the stored token,
// so this scenario gets its own browser context and the others keep their session.
{
  const own=await browser.newContext({baseURL:BASE,viewport:VIEWPORT,deviceScaleFactor:2,locale:'en-US',timezoneId:'Europe/Warsaw',storageState:await context.storageState()});
  const page=await own.newPage();
  await page.route('**/api/v1/users/me',safe(route=>route.fulfill({status:401,json:{message:'Unauthorized'}})));
  await page.goto('/products');
  await page.waitForURL(/\/login/);
  await page.getByRole('button',{name:'Sign in'}).waitFor();
  await shoot(page,'login-401');
  await own.close();
}

// The real product with one field patched by route.fetch() (S04L01).
{
  const page=await context.newPage();
  await page.route('**/api/v1/products/1',safe(async route=>{
    const response=await route.fetch();
    const product=await response.json();
    await route.fulfill({response,json:{...product,stockQuantity:0}});
  }));
  await page.goto('/products/1');
  await page.getByTestId('product-stock').filter({hasText:'Out of stock'}).waitFor();
  await shoot(page,'details-out-of-stock',{stock:await box(page,'product-stock'),add:await box(page,'add-to-cart')});
  await page.close();
}

// Checkout: the order request held by a gate (Processing...), then the write guard's 500 (S05L03, S05L06).
async function checkoutPage(orderHandler){
  const page=await context.newPage();
  await mockCart(page,[laptop],[{productId:1,quantity:2}]);
  await page.route('**/api/v1/products/1',safe(route=>route.fulfill({json:laptop})));
  await page.route('**/api/v1/orders',safe(route=>route.request().method()==='POST'?orderHandler(route):route.fulfill({json:[]})));
  await page.goto('/checkout');
  await page.getByTestId('checkout-form').waitFor();
  const form=page.getByTestId('checkout-form');
  await form.getByTestId('checkout-street-input').fill(address.street);
  await form.getByTestId('checkout-city-input').fill(address.city);
  await form.getByTestId('checkout-state-input').fill(address.state);
  await form.getByTestId('checkout-zip-input').fill(address.zipCode);
  await form.getByTestId('checkout-country-input').fill(address.country);
  return page;
}
{
  const held=gate();
  const page=await checkoutPage(async route=>{await held.wait;await route.fulfill({status:500,json:{message:'Order creation blocked by test fixture'}});});
  await shoot(page,'checkout-filled',{submit:await box(page,'checkout-submit-button')});
  await page.getByTestId('checkout-submit-button').click();
  await page.getByTestId('checkout-submit-button').filter({hasText:'Processing...'}).waitFor();
  await shoot(page,'checkout-processing',{submit:await box(page,'checkout-submit-button')});
  page.once('dialog',dialog=>void dialog.accept());
  held.release();
  await page.waitForTimeout(800);
  await page.close();
}
{
  const page=await checkoutPage(route=>route.fulfill({status:500,json:{message:'Order creation blocked by test fixture'}}));
  const dialog=page.waitForEvent('dialog');
  await page.getByTestId('checkout-submit-button').click();
  const shown=await dialog;alerts['checkout-guard']=shown.message();await shown.accept();
  await page.getByTestId('checkout-submit-button').filter({hasText:'Place Order'}).waitFor();
  await shoot(page,'checkout-guard',{submit:await box(page,'checkout-submit-button')});
  await page.close();
}

// Admin panel (S05L04), read only, when admin credentials are given.
if(adminUser&&adminPass){
  const adminSignIn=await api.post('/api/v1/users/signin',{data:{username:adminUser,password:adminPass}});
  if(!adminSignIn.ok())throw new Error('Admin sign-in failed: '+adminSignIn.status());
  const admin=await adminSignIn.json();
  const adminContext=await browser.newContext({baseURL:BASE,viewport:VIEWPORT,deviceScaleFactor:2,locale:'en-US',timezoneId:'Europe/Warsaw',
    storageState:{cookies:[],origins:[{origin:new URL(BASE).origin,localStorage:[{name:'token',value:admin.token},{name:'refreshToken',value:admin.refreshToken}]}]}});
  for(const [name,path] of [['admin-dashboard','/admin'],['admin-products','/admin/products'],['admin-orders','/admin/orders'],['admin-inventory','/admin/inventory']]){
    const page=await adminContext.newPage();
    await page.route('**/api/**',safe(route=>route.request().method()==='GET'?route.fallback():route.fulfill({status:500,json:{message:'Admin mutation blocked by capture script'}})));
    await page.goto(path);
    await page.waitForLoadState('networkidle').catch(()=>{});
    await page.waitForTimeout(900);
    await shoot(page,name);
    await page.close();
  }
  await adminContext.close();
}

const cartAfter=await (await api.get('/api/v1/cart',auth)).text();
console.log(cartBefore===cartAfter?'Real cart unchanged.':'WARNING: real cart changed\nbefore '+cartBefore+'\nafter  '+cartAfter);
await writeFile(new URL('shots.js',out),'// Generated by scripts/capture-app.mjs. Boxes are CSS pixels of a '+VIEWPORT.width+'×'+VIEWPORT.height+' viewport.\nwindow.APP_SHOTS='+JSON.stringify({viewport:VIEWPORT,shots,alerts},null,1)+';\n');
await browser.close();await api.dispose();
