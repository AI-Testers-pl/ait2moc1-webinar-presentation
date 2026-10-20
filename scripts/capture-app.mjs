// Screens of the real demo app for the slides. The frontend is real; states the slides talk about
// (500, loading, the stateful cart) are produced with the same page.route() mocks as in the course.
// Usage: APP_USER=… APP_PASS=… npm run capture   (Google Chrome, playwright-core from devDependencies)
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium,request} from 'playwright-core';

const BASE=process.env.APP_URL||'https://aitesters.byst.re';
const {APP_USER:username,APP_PASS:password}=process.env;
if(!username||!password)throw new Error('Set APP_USER and APP_PASS');
const out=new URL('../assets/app/',import.meta.url);
const VIEWPORT={width:1280,height:760};

// Handlers never throw: on any error the request is aborted, never passed on.
const safe=handler=>async route=>{try{await handler(route);}catch{await route.abort().catch(()=>{});}};
function gate(){let release=()=>{};const wait=new Promise(resolve=>{release=resolve;});return {wait,release};}

const laptop={id:1,name:'Mock Laptop',description:'Laptop from the cart spec, price 100.50.',price:100.5,stockQuantity:25,category:'Electronics',
  imageUrl:'/images/mac.png',createdAt:'2026-07-16T03:01:00.000Z',updatedAt:'2026-07-16T03:01:00.000Z'};

// The cart mock from src/mocks/cartApi.ts (S04L02), rewritten in plain JS.
async function mockCart(page,products){
  const items=[];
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
const shots={};
async function shoot(page,name,boxes={}){
  await page.mouse.move(VIEWPORT.width-2,VIEWPORT.height-2);
  await page.waitForTimeout(350);
  await page.screenshot({path:new URL(name+'.jpg',out).pathname,type:'jpeg',quality:86});
  shots[name]={file:'assets/app/'+name+'.jpg',url:page.url().replace(BASE,'aitesters.byst.re'),boxes};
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
  await page.getByTestId('quantity-value').getByText('2').waitFor().catch(()=>{});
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

const cartAfter=await (await api.get('/api/v1/cart',auth)).text();
console.log(cartBefore===cartAfter?'Real cart unchanged.':'WARNING: real cart changed\nbefore '+cartBefore+'\nafter  '+cartAfter);
await writeFile(new URL('shots.js',out),'// Generated by scripts/capture-app.mjs. Boxes are CSS pixels of a '+VIEWPORT.width+'×'+VIEWPORT.height+' viewport.\nwindow.APP_SHOTS='+JSON.stringify({viewport:VIEWPORT,shots},null,1)+';\n');
await browser.close();await api.dispose();
