import { useState } from "react";

const B="#0a0a0a",C="#F5F0E8",G="#C9A24A",M="#666",GR="#1a1a1a";
const sf={fontFamily:"'Inter',system-ui,sans-serif"};
const P="#9B30FF";

const Tab=({label,active,onClick,badge})=>(
  <button onClick={onClick} style={{...sf,background:active?C:"transparent",color:active?B:M,
    border:active?"none":"1px solid #2a2a2a",borderRadius:2,padding:"9px 20px",
    fontSize:11,fontWeight:800,letterSpacing:".1em",textTransform:"uppercase",cursor:"pointer",
    position:"relative"}}>
    {label}
    {badge&&<span style={{position:"absolute",top:-6,right:-6,background:G,color:B,
      fontSize:8,fontWeight:900,padding:"2px 5px",borderRadius:999}}>{badge}</span>}
  </button>
);

const CodeBlock=({code,lang,title})=>{
  const [copied,setCopied]=useState(false);
  const copy=()=>{navigator.clipboard.writeText(code).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),2000)})};
  return(
    <div style={{marginBottom:20}}>
      {title&&<div style={{...sf,fontSize:10,fontWeight:700,color:M,letterSpacing:".1em",
        textTransform:"uppercase",marginBottom:6}}>{title}</div>}
      <div style={{position:"relative",background:"#050505",border:"1px solid #1f1f1f",borderRadius:4}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",
          padding:"8px 14px",borderBottom:"1px solid #1a1a1a"}}>
          <span style={{...sf,fontSize:9,color:"#444",fontWeight:700,letterSpacing:".08em"}}>{lang||"JS"}</span>
          <button onClick={copy} style={{...sf,background:copied?"#1a3a1a":"#1a1a1a",color:copied?"#34d399":M,
            border:"none",fontSize:9,fontWeight:800,letterSpacing:".08em",textTransform:"uppercase",
            padding:"4px 10px",borderRadius:2,cursor:"pointer"}}>
            {copied?"✓ Copied":"Copy"}
          </button>
        </div>
        <pre style={{padding:"16px 14px",fontSize:11.5,color:"#a8b4c8",lineHeight:1.7,
          overflowX:"auto",margin:0,fontFamily:"'Courier New',monospace",whiteSpace:"pre-wrap",
          wordBreak:"break-word"}}>{code}</pre>
      </div>
    </div>
  );
};

const Step=({n,title,desc,children,done})=>(
  <div style={{display:"flex",gap:16,marginBottom:28}}>
    <div style={{width:32,height:32,borderRadius:"50%",background:done?"#1a3a1a":GR,
      border:`1px solid ${done?"#34d399":"#333"}`,display:"flex",alignItems:"center",
      justifyContent:"center",flexShrink:0,marginTop:2}}>
      <span style={{...sf,fontSize:12,fontWeight:900,color:done?"#34d399":M}}>{done?"✓":n}</span>
    </div>
    <div style={{flex:1}}>
      <div style={{...sf,fontSize:14,fontWeight:800,color:C,marginBottom:4}}>{title}</div>
      {desc&&<div style={{...sf,fontSize:12,color:M,lineHeight:1.6,marginBottom:12}}>{desc}</div>}
      {children}
    </div>
  </div>
);

const Pill=({t,c,bg})=><span style={{...sf,background:bg||"#1a1a1a",color:c||M,
  fontSize:9,fontWeight:800,padding:"3px 9px",borderRadius:999,
  border:`1px solid ${c||M}33`,letterSpacing:".06em",textTransform:"uppercase",
  display:"inline-block",marginRight:4,marginBottom:4}}>{t}</span>;

const Alert=({type,children})=>{
  const styles={info:{bg:"#001a2e",border:"#004080",c:"#60a5fa"},
    warn:{bg:"#1a1200",border:"#664400",c:G},
    success:{bg:"#001a0a",border:"#004020",c:"#34d399"}};
  const s=styles[type]||styles.info;
  return<div style={{background:s.bg,border:`1px solid ${s.border}`,borderRadius:4,
    padding:"12px 14px",marginBottom:14,...sf,fontSize:12,color:s.c,lineHeight:1.6}}>{children}</div>;
};

const PRODUCTS=[
  {id:"T001",name:"Single Until Series B Tee",price:42,printful_id:"@embed_tee_black",
    variants:[{color:"Black/Cream",shopify_variant:"44001234567890",printful_variant:"12345"},
              {color:"White/Black",shopify_variant:"44001234567891",printful_variant:"12346"},
              {color:"Gold/Black",shopify_variant:"44001234567892",printful_variant:"12347"}]},
  {id:"H001",name:"Single Until Series B Hoodie",price:68,printful_id:"@embed_hoodie",
    variants:[{color:"Black/Cream",shopify_variant:"44001234567893",printful_variant:"12348"},
              {color:"Gold/Black",shopify_variant:"44001234567894",printful_variant:"12349"}]},
  {id:"C001",name:"Founder Cap",price:34,printful_id:"@embed_cap",
    variants:[{color:"Black",shopify_variant:"44001234567895",printful_variant:"12350"},
              {color:"White",shopify_variant:"44001234567896",printful_variant:"12351"}]},
  {id:"T002",name:"No VC No Problem Tee",price:42,printful_id:"@embed_tee_novc",
    variants:[{color:"Black/Cream",shopify_variant:"44001234567897",printful_variant:"12352"},
              {color:"White/Black",shopify_variant:"44001234567898",printful_variant:"12353"}]},
  {id:"T003",name:"Execution > Everything Tee",price:42,printful_id:"@embed_tee_exec",
    variants:[{color:"Black/Cream",shopify_variant:"44001234567899",printful_variant:"12354"},
              {color:"White/Black",shopify_variant:"44001234567900",printful_variant:"12355"},
              {color:"Gold/Black",shopify_variant:"44001234567901",printful_variant:"12356"}]},
  {id:"B001",name:"Founder Pack Bundle",price:119,printful_id:"@bundle",
    variants:[{color:"All Black",shopify_variant:"44001234567902",printful_variant:"bundle_01"},
              {color:"Black+Gold",shopify_variant:"44001234567903",printful_variant:"bundle_02"}]},
];

export default function App(){
  const [tab,setTab]=useState("instagram");
  const [igStep,setIgStep]=useState(0);
  const [shopifyStep,setShopifyStep]=useState(0);
  const [selectedProd,setSelectedProd]=useState(0);

  return(
    <div style={{background:B,minHeight:"100vh",color:C,...sf}}>
      {/* Header */}
      <div style={{background:"#0c0c0c",borderBottom:"1px solid #1a1a1a",padding:"16px 28px",
        display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div>
          <div style={{fontSize:16,fontWeight:900,letterSpacing:".06em",textTransform:"uppercase"}}>
            Founders Uniform<sup style={{fontSize:8,color:M,fontWeight:400}}>®</sup>
            <span style={{color:M,fontWeight:400,fontSize:13,marginLeft:8}}>· Integration Hub</span>
          </div>
          <div style={{fontSize:10,color:M,letterSpacing:".1em",textTransform:"uppercase",marginTop:2}}>
            Instagram UGC · Shopify Cart API · Printful Product IDs
          </div>
        </div>
        <div style={{display:"flex",gap:6}}>
          <Pill t="Shopify" c="#96bf48" bg="#1a2a0a"/>
          <Pill t="Printful" c="#ff6b35" bg="#2a1508"/>
          <Pill t="Instagram" c="#e1306c" bg="#2a0814"/>
        </div>
      </div>

      {/* Tabs */}
      <div style={{padding:"20px 28px 0",display:"flex",gap:8,borderBottom:"1px solid #1a1a1a",
        paddingBottom:0,overflowX:"auto"}}>
        {[["instagram","📸 Instagram UGC"],["shopify","🛒 Shopify Cart API"],
          ["printful","🖨️ Printful IDs"],["env","🔑 Env Config"],["checklist","✅ Launch Checklist"]].map(([id,label])=>(
          <Tab key={id} label={label} active={tab===id} onClick={()=>setTab(id)}/>
        ))}
      </div>

      <div style={{padding:"28px",maxWidth:960,margin:"0 auto"}}>

        {/* ══════════════════ INSTAGRAM UGC ══════════════════ */}
        {tab==="instagram"&&(
          <div>
            <div style={{marginBottom:28}}>
              <div style={{fontSize:11,fontWeight:700,color:G,letterSpacing:".14em",textTransform:"uppercase",marginBottom:6}}>Instagram UGC Integration</div>
              <div style={{fontSize:22,fontWeight:900,textTransform:"uppercase",color:C,marginBottom:8}}>Founder Wall — Real Photos</div>
              <div style={{fontSize:13,color:M,lineHeight:1.7,maxWidth:680}}>
                Replace the emoji placeholders in the Founder Wall with real UGC photos pulled from Instagram using the Instagram Graph API. Two approaches: <strong style={{color:C}}>hashtag search</strong> (public posts tagged #FoundersUniform) and <strong style={{color:C}}>tagged mentions</strong> (@FoundersUniform mentions).
              </div>
            </div>

            <Alert type="warn">
              ⚠️ Instagram Graph API requires a <strong>Facebook Business Account + Instagram Professional Account</strong> connected to a Meta App. Personal accounts cannot access the Graph API.
            </Alert>

            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20,marginBottom:28}}>
              {[{title:"Approach A — Hashtag Feed",desc:"Pull all public posts tagged #FoundersUniform. Best for organic UGC discovery.",pros:["No user consent needed for public posts","Auto-discovers new posts","Works at scale"],cons:["Requires approved hashtag search permission","7-day results limit per hashtag"],badge:"Recommended"},
                {title:"Approach B — @Mention Tracking",desc:"Pull posts where users tag @FoundersUniform. Higher intent, lower volume.",pros:["Direct brand mentions","Higher quality photos","User opted in"],cons:["Lower volume initially","Requires Mentions permission approval"],badge:""}].map((a,i)=>(
                <div key={i} style={{background:GR,border:`1px solid #2a2a2a`,borderRadius:6,padding:20}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                    <div style={{fontSize:13,fontWeight:800,color:C}}>{a.title}</div>
                    {a.badge&&<span style={{background:G+"22",color:G,fontSize:9,fontWeight:800,padding:"2px 8px",borderRadius:999,border:`1px solid ${G}44`}}>{a.badge}</span>}
                  </div>
                  <div style={{fontSize:11,color:M,lineHeight:1.5,marginBottom:12}}>{a.desc}</div>
                  <div style={{marginBottom:6}}>
                    {a.pros.map(p=><div key={p} style={{fontSize:11,color:"#34d399",marginBottom:4}}>✓ {p}</div>)}
                  </div>
                  <div>
                    {a.cons.map(c=><div key={c} style={{fontSize:11,color:"#f87171",marginBottom:4}}>✗ {c}</div>)}
                  </div>
                </div>
              ))}
            </div>

            <Step n={1} title="Create Meta App + Get Instagram Access Token"
              desc="Go to developers.facebook.com → Create App → Business type → Add Instagram Graph API product.">
              <CodeBlock lang="STEPS" title="Meta Developer Console Setup" code={`1. Go to: https://developers.facebook.com/apps/
2. Click "Create App" → Choose "Business" type
3. Add product: Instagram Graph API
4. Settings → Basic:
   - App Domain: shop.foundersnest.io
   - Privacy Policy URL: shop.foundersnest.io/privacy
5. Instagram → Basic Display:
   - Valid OAuth Redirect URIs: https://shop.foundersnest.io/auth/instagram/callback
6. Get your tokens:
   - App ID → INSTAGRAM_APP_ID
   - App Secret → INSTAGRAM_APP_SECRET
7. Generate a Long-Lived Access Token (valid 60 days, refresh monthly):
   GET https://graph.instagram.com/refresh_access_token
     ?grant_type=ig_refresh_token
     &access_token={your-token}`}/>
            </Step>

            <Step n={2} title="Fetch Hashtag UGC — Instagram Graph API"
              desc="Search recent public posts tagged #FoundersUniform and pull media URLs.">
              <CodeBlock lang="JS — pages/api/ugc.js (Next.js)" title="API Route: Fetch UGC Photos" code={`// pages/api/ugc.js
// Fetches recent #FoundersUniform posts from Instagram Graph API
// Cache results in Redis/KV for 1 hour to avoid rate limits

const IG_ACCESS_TOKEN = process.env.INSTAGRAM_ACCESS_TOKEN;
const IG_BUSINESS_ID  = process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID;

export default async function handler(req, res) {
  try {
    // Step 1: Get hashtag ID for #FoundersUniform
    const hashtagRes = await fetch(
      \`https://graph.facebook.com/v19.0/ig_hashtag_search\` +
      \`?user_id=\${IG_BUSINESS_ID}\` +
      \`&q=FoundersUniform\` +
      \`&access_token=\${IG_ACCESS_TOKEN}\`
    );
    const { data: [{ id: hashtagId }] } = await hashtagRes.json();

    // Step 2: Get recent media for that hashtag
    const mediaRes = await fetch(
      \`https://graph.facebook.com/v19.0/\${hashtagId}/recent_media\` +
      \`?user_id=\${IG_BUSINESS_ID}\` +
      \`&fields=id,media_url,thumbnail_url,permalink,caption,media_type,timestamp\` +
      \`&limit=24\` +
      \`&access_token=\${IG_ACCESS_TOKEN}\`
    );
    const { data: posts } = await mediaRes.json();

    // Step 3: Filter to IMAGE type only, exclude Reels/Stories
    const photos = posts
      .filter(p => p.media_type === "IMAGE")
      .map(p => ({
        id:        p.id,
        url:       p.media_url,
        permalink: p.permalink,
        caption:   p.caption?.slice(0, 120) || "",
        timestamp: p.timestamp,
      }));

    // Cache header — Vercel Edge / CDN will cache for 1hr
    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate");
    res.status(200).json({ photos, count: photos.length });

  } catch (err) {
    console.error("UGC fetch error:", err);
    res.status(500).json({ error: "Failed to fetch UGC", photos: [] });
  }
}`}/>
            </Step>

            <Step n={3} title="Founder Wall Component — React with Real Photos"
              desc="Replace the emoji placeholders with real Instagram photos. Falls back to placeholder on load error.">
              <CodeBlock lang="TSX — FounderWall.tsx" title="Founder Wall with Live UGC" code={`// components/FounderWall.tsx
import { useEffect, useState } from "react";

interface UGCPhoto {
  id: string;
  url: string;
  permalink: string;
  caption: string;
  timestamp: string;
}

// Fallback placeholder if API fails or photos aren't loaded yet
const FALLBACK_PHOTOS: UGCPhoto[] = [
  { id:"f1", url:"", permalink:"https://instagram.com/foundersnest",
    caption:"Building in the pre-Series B era 🚀 #FoundersUniform", timestamp:"" },
  { id:"f2", url:"", permalink:"#", caption:"Shipped 3 features today. No feelings. #FoundersUniform", timestamp:"" },
  { id:"f3", url:"", permalink:"#", caption:"Fundraising Mode activated. #FoundersUniform", timestamp:"" },
  { id:"f4", url:"", permalink:"#", caption:"No VC No Problem. #FoundersUniform", timestamp:"" },
  { id:"f5", url:"", permalink:"#", caption:"Built Different. #FoundersUniform", timestamp:"" },
  { id:"f6", url:"", permalink:"#", caption:"Execution > Everything. #FoundersUniform", timestamp:"" },
];

export default function FounderWall() {
  const [photos, setPhotos] = useState<UGCPhoto[]>(FALLBACK_PHOTOS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/ugc")
      .then(r => r.json())
      .then(({ photos: igPhotos }) => {
        if (igPhotos?.length > 0) setPhotos(igPhotos.slice(0, 6));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="founder-wall">
      <p className="section-label">Community</p>
      <h2 className="section-title">Founders Wearing the Uniform</h2>

      <div className="wall-grid">
        {photos.map((photo, i) => (
          <a
            key={photo.id}
            href={photo.permalink}
            target="_blank"
            rel="noopener noreferrer"
            className={\`wall-item \${i === 0 ? "wall-item--wide" : ""}\`}
          >
            {photo.url ? (
              // Real Instagram photo
              <img
                src={photo.url}
                alt={photo.caption}
                className="wall-photo"
                loading="lazy"
                onError={e => {
                  // If photo URL expires (Instagram URLs expire), show placeholder
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            ) : (
              // Placeholder while waiting for UGC
              <div className="wall-placeholder">
                <span className="wall-placeholder-icon">👤</span>
                <span className="wall-placeholder-text">
                  Tag @FoundersUniform
                </span>
              </div>
            )}

            {/* Hover overlay */}
            <div className="wall-overlay">
              <span className="wall-overlay-ig">View on Instagram ↗</span>
              <span className="wall-overlay-caption">
                {photo.caption.slice(0, 60)}...
              </span>
            </div>

            {/* Loading skeleton */}
            {loading && <div className="wall-skeleton" />}
          </a>
        ))}

        {/* Always show "Add your photo" CTA as last item */}
        <a
          href="https://instagram.com"
          target="_blank"
          className="wall-item wall-cta"
        >
          <div className="wall-cta-inner">
            <span style={{ fontSize: 32 }}>📸</span>
            <span className="wall-cta-title">Add your photo</span>
            <span className="wall-cta-tag">Tag #FoundersUniform</span>
          </div>
        </a>
      </div>
    </section>
  );
}`}/>
            </Step>

            <Step n={4} title="Auto-refresh Token (Cron Job)"
              desc="Instagram tokens expire every 60 days. Set up a cron to refresh automatically.">
              <CodeBlock lang="JS — vercel.json + refresh route" title="Token Auto-Refresh Cron" code={`// vercel.json — runs every 30 days
{
  "crons": [
    {
      "path": "/api/refresh-ig-token",
      "schedule": "0 9 1,15 * *"
    }
  ]
}

// pages/api/refresh-ig-token.js
export default async function handler(req, res) {
  // Verify cron secret to prevent abuse
  if (req.headers.authorization !== \`Bearer \${process.env.CRON_SECRET}\`) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const currentToken = process.env.INSTAGRAM_ACCESS_TOKEN;

  const refreshRes = await fetch(
    \`https://graph.instagram.com/refresh_access_token\` +
    \`?grant_type=ig_refresh_token&access_token=\${currentToken}\`
  );
  const { access_token, expires_in } = await refreshRes.json();

  // Update token in Vercel env via Vercel API
  await fetch(
    \`https://api.vercel.com/v10/projects/\${process.env.VERCEL_PROJECT_ID}/env\`,
    {
      method: "PATCH",
      headers: {
        Authorization: \`Bearer \${process.env.VERCEL_TOKEN}\`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([{
        key: "INSTAGRAM_ACCESS_TOKEN",
        value: access_token,
        target: ["production"],
      }]),
    }
  );

  res.json({ refreshed: true, expires_in });
}`}/>
            </Step>
          </div>
        )}

        {/* ══════════════════ SHOPIFY CART API ══════════════════ */}
        {tab==="shopify"&&(
          <div>
            <div style={{marginBottom:28}}>
              <div style={{fontSize:11,fontWeight:700,color:"#96bf48",letterSpacing:".14em",textTransform:"uppercase",marginBottom:6}}>Shopify Storefront API</div>
              <div style={{fontSize:22,fontWeight:900,textTransform:"uppercase",color:C,marginBottom:8}}>Cart API Integration</div>
              <div style={{fontSize:13,color:M,lineHeight:1.7,maxWidth:680}}>
                Wire the Add to Cart buttons to Shopify's Storefront API using GraphQL. This creates a real cart, manages line items, and redirects to Shopify's hosted checkout — PCI compliant with no card data on your server.
              </div>
            </div>

            <Alert type="info">
              💡 Use the <strong>Storefront API</strong> (not Admin API) for cart operations. It's public-safe and designed for headless storefronts. Generate a Storefront Access Token in Shopify Admin → Apps → Develop Apps.
            </Alert>

            <Step n={1} title="Create Shopify Storefront Access Token"
              desc="Shopify Admin → Settings → Apps and sales channels → Develop apps → Create an app → Configure Storefront API scopes.">
              <CodeBlock lang="REQUIRED SCOPES" title="Storefront API Permissions Needed" code={`Storefront API access scopes to enable:
✓ unauthenticated_read_product_listings
✓ unauthenticated_write_checkouts
✓ unauthenticated_write_customers
✓ unauthenticated_read_selling_plans

Your Storefront Access Token will look like:
shpat_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

Store URL format:
https://founders-uniform.myshopify.com/api/2024-01/graphql.json`}/>
            </Step>

            <Step n={2} title="Cart API Client — Create, Add, Update, Checkout"
              desc="A complete TypeScript client for all cart operations needed in the store.">
              <CodeBlock lang="TS — lib/shopify-cart.ts" title="Shopify Cart Client (Full)" code={`// lib/shopify-cart.ts
const SHOPIFY_DOMAIN    = process.env.NEXT_PUBLIC_SHOPIFY_DOMAIN!;
const STOREFRONT_TOKEN  = process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_TOKEN!;
const API_URL = \`https://\${SHOPIFY_DOMAIN}/api/2024-01/graphql.json\`;

async function shopifyFetch<T>(query: string, variables = {}): Promise<T> {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": STOREFRONT_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });
  const { data, errors } = await res.json();
  if (errors) throw new Error(errors[0].message);
  return data;
}

// ── CREATE CART ─────────────────────────────────────────────────────
export async function createCart(lines?: CartLine[]) {
  const data = await shopifyFetch<{ cartCreate: { cart: Cart } }>(\`
    mutation cartCreate($input: CartInput!) {
      cartCreate(input: $input) {
        cart {
          id
          checkoutUrl
          totalQuantity
          cost { totalAmount { amount currencyCode } }
          lines(first: 10) {
            edges {
              node {
                id
                quantity
                merchandise {
                  ... on ProductVariant {
                    id
                    title
                    price { amount }
                    product { title featuredImage { url } }
                  }
                }
              }
            }
          }
        }
      }
    }
  \`, { input: { lines: lines || [] } });
  return data.cartCreate.cart;
}

// ── ADD LINE ITEMS TO EXISTING CART ─────────────────────────────────
export async function addToCart(cartId: string, lines: CartLine[]) {
  const data = await shopifyFetch<{ cartLinesAdd: { cart: Cart } }>(\`
    mutation cartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
      cartLinesAdd(cartId: $cartId, lines: $lines) {
        cart {
          id
          totalQuantity
          checkoutUrl
          cost { totalAmount { amount currencyCode } }
          lines(first: 20) {
            edges {
              node {
                id
                quantity
                merchandise {
                  ... on ProductVariant {
                    id
                    title
                    price { amount }
                    product { title featuredImage { url } }
                  }
                }
              }
            }
          }
        }
      }
    }
  \`, { cartId, lines });
  return data.cartLinesAdd.cart;
}

// ── REMOVE LINE ITEM ─────────────────────────────────────────────────
export async function removeFromCart(cartId: string, lineIds: string[]) {
  const data = await shopifyFetch<{ cartLinesRemove: { cart: Cart } }>(\`
    mutation cartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
      cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
        cart { id totalQuantity checkoutUrl
          cost { totalAmount { amount currencyCode } }
        }
      }
    }
  \`, { cartId, lineIds });
  return data.cartLinesRemove.cart;
}

// ── GET CART ─────────────────────────────────────────────────────────
export async function getCart(cartId: string) {
  const data = await shopifyFetch<{ cart: Cart }>(\`
    query getCart($cartId: ID!) {
      cart(id: $cartId) {
        id checkoutUrl totalQuantity
        cost { totalAmount { amount currencyCode } }
        lines(first: 20) {
          edges {
            node {
              id quantity
              merchandise {
                ... on ProductVariant {
                  id title price { amount }
                  product { title featuredImage { url } }
                }
              }
            }
          }
        }
      }
    }
  \`, { cartId });
  return data.cart;
}

// ── TYPES ─────────────────────────────────────────────────────────────
export interface CartLine {
  merchandiseId: string;  // Shopify variant GID: gid://shopify/ProductVariant/44001234567890
  quantity: number;
}

export interface Cart {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: { totalAmount: { amount: string; currencyCode: string } };
  lines: { edges: Array<{ node: CartLineNode }> };
}

export interface CartLineNode {
  id: string;
  quantity: number;
  merchandise: {
    id: string;
    title: string;
    price: { amount: string };
    product: { title: string; featuredImage: { url: string } };
  };
}`}/>
            </Step>

            <Step n={3} title="Cart Context — Global State with localStorage Persistence"
              desc="Wrap your app in a CartProvider so cart state persists across pages and refreshes.">
              <CodeBlock lang="TSX — context/CartContext.tsx" title="Cart Context Provider" code={`// context/CartContext.tsx
"use client";
import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { createCart, addToCart, removeFromCart, getCart, Cart, CartLine } from "@/lib/shopify-cart";

interface CartContextType {
  cart:        Cart | null;
  cartId:      string | null;
  itemCount:   number;
  total:       string;
  isOpen:      boolean;
  isLoading:   boolean;
  openCart:    () => void;
  closeCart:   () => void;
  addItem:     (variantId: string, qty?: number) => Promise<void>;
  removeItem:  (lineId: string) => Promise<void>;
  goToCheckout: () => void;
}

const CartCtx = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart]       = useState<Cart | null>(null);
  const [cartId, setCartId]   = useState<string | null>(null);
  const [isOpen, setIsOpen]   = useState(false);
  const [isLoading, setLoading] = useState(false);

  // Rehydrate cart from localStorage on mount
  useEffect(() => {
    const storedId = localStorage.getItem("fu_cart_id");
    if (storedId) {
      setCartId(storedId);
      getCart(storedId)
        .then(setCart)
        .catch(() => localStorage.removeItem("fu_cart_id"));
    }
  }, []);

  const addItem = useCallback(async (variantId: string, qty = 1) => {
    setLoading(true);
    try {
      const line: CartLine = {
        merchandiseId: \`gid://shopify/ProductVariant/\${variantId}\`,
        quantity: qty,
      };

      let updatedCart: Cart;

      if (cartId) {
        updatedCart = await addToCart(cartId, [line]);
      } else {
        updatedCart = await createCart([line]);
        localStorage.setItem("fu_cart_id", updatedCart.id);
        setCartId(updatedCart.id);
      }

      setCart(updatedCart);
      setIsOpen(true); // Auto-open drawer on add
    } finally {
      setLoading(false);
    }
  }, [cartId]);

  const removeItem = useCallback(async (lineId: string) => {
    if (!cartId) return;
    setLoading(true);
    try {
      const updatedCart = await removeFromCart(cartId, [lineId]);
      setCart(updatedCart);
    } finally {
      setLoading(false);
    }
  }, [cartId]);

  const goToCheckout = () => {
    if (cart?.checkoutUrl) window.location.href = cart.checkoutUrl;
  };

  return (
    <CartCtx.Provider value={{
      cart, cartId,
      itemCount: cart?.totalQuantity ?? 0,
      total:     cart?.cost.totalAmount.amount ?? "0",
      isOpen, isLoading,
      openCart:  () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      addItem, removeItem, goToCheckout,
    }}>
      {children}
    </CartCtx.Provider>
  );
}

export const useCart = () => {
  const ctx = useContext(CartCtx);
  if (!ctx) throw new Error("useCart must be inside CartProvider");
  return ctx;
};`}/>
            </Step>

            <Step n={4} title="Add to Cart Button — Wire to Real Shopify Variant IDs"
              desc="Drop this into any product card. Pass the real Shopify variant ID from the product map below.">
              <CodeBlock lang="TSX — AddToCartButton.tsx" title="Add to Cart Button Component" code={`// components/AddToCartButton.tsx
"use client";
import { useState } from "react";
import { useCart } from "@/context/CartContext";

interface Props {
  variantId:   string;  // e.g. "44001234567890" — from Printful/Shopify product map
  productName: string;
  price:       number;
  label?:      string;
  className?:  string;
}

export default function AddToCartButton({
  variantId, productName, price, label = "Add to Cart", className
}: Props) {
  const { addItem, isLoading } = useCart();
  const [added, setAdded]     = useState(false);

  const handleAdd = async () => {
    await addItem(variantId);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <button
      onClick={handleAdd}
      disabled={isLoading}
      className={className}
      style={{
        background: added ? "#1a3a1a" : "#F5F0E8",
        color:      added ? "#34d399" : "#0a0a0a",
        transition: "all 0.2s",
        cursor:     isLoading ? "wait" : "pointer",
      }}
    >
      {isLoading ? "Adding..." : added ? "✓ Added!" : \`\${label} — $\${price}\`}
    </button>
  );
}

// Usage in product card:
// <AddToCartButton
//   variantId="44001234567890"
//   productName="Single Until Series B Tee"
//   price={42}
//   label="Add to Cart"
//   className="add-to-cart-big"
// />`}/>
            </Step>
          </div>
        )}

        {/* ══════════════════ PRINTFUL PRODUCT IDs ══════════════════ */}
        {tab==="printful"&&(
          <div>
            <div style={{marginBottom:28}}>
              <div style={{fontSize:11,fontWeight:700,color:"#ff6b35",letterSpacing:".14em",textTransform:"uppercase",marginBottom:6}}>Printful Integration</div>
              <div style={{fontSize:22,fontWeight:900,textTransform:"uppercase",color:C,marginBottom:8}}>Product ID Mapping</div>
              <div style={{fontSize:13,color:M,lineHeight:1.7,maxWidth:680}}>
                Every Shopify variant maps to a Printful product variant. When an order comes in, Printful's webhook auto-fulfills it. Below is the complete product map — replace placeholder IDs with your real IDs from Printful Dashboard → Products.
              </div>
            </div>

            <Alert type="warn">
              ⚠️ The IDs below are <strong>placeholders</strong>. Get your real IDs from: Printful Dashboard → Stores → Your Store → Products → click a product → copy the Variant ID from the URL or API.
            </Alert>

            {/* Product selector */}
            <div style={{display:"flex",gap:6,marginBottom:20,flexWrap:"wrap"}}>
              {PRODUCTS.map((p,i)=>(
                <button key={p.id} onClick={()=>setSelectedProd(i)}
                  style={{...sf,background:selectedProd===i?C:"#1a1a1a",color:selectedProd===i?B:M,
                    border:`1px solid ${selectedProd===i?"transparent":"#2a2a2a"}`,borderRadius:2,
                    padding:"7px 14px",fontSize:10,fontWeight:800,letterSpacing:".08em",
                    textTransform:"uppercase",cursor:"pointer"}}>
                  {p.id}
                </button>
              ))}
            </div>

            {/* Selected product detail */}
            {(()=>{
              const p=PRODUCTS[selectedProd];
              return(
                <div style={{background:GR,border:"1px solid #2a2a2a",borderRadius:6,padding:24,marginBottom:24}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16}}>
                    <div>
                      <div style={{fontSize:16,fontWeight:900,color:C,marginBottom:4}}>{p.name}</div>
                      <div style={{display:"flex",gap:6}}>
                        <Pill t={`$${p.price}`} c={G} bg={G+"11"}/>
                        <Pill t={`${p.variants.length} variants`} c="#60a5fa" bg="#001a2e"/>
                        <Pill t={p.id} c={"#ff6b35"} bg="#2a0a00"/>
                      </div>
                    </div>
                    <div style={{fontSize:10,color:M,textAlign:"right"}}>
                      <div style={{marginBottom:2}}>Printful Product ID:</div>
                      <div style={{fontFamily:"'Courier New',monospace",color:C,fontSize:11}}>{p.printful_id}</div>
                    </div>
                  </div>

                  <table style={{width:"100%",borderCollapse:"collapse"}}>
                    <thead>
                      <tr style={{borderBottom:"1px solid #2a2a2a"}}>
                        {["Color/Style","Shopify Variant ID","Printful Variant ID","GID for Cart API"].map(h=>(
                          <th key={h} style={{...sf,fontSize:9,fontWeight:700,color:M,letterSpacing:".08em",
                            textTransform:"uppercase",padding:"8px 10px",textAlign:"left"}}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {p.variants.map((v,i)=>(
                        <tr key={i} style={{borderBottom:"1px solid #1a1a1a"}}>
                          <td style={{...sf,fontSize:12,color:C,padding:"10px 10px",fontWeight:600}}>{v.color}</td>
                          <td style={{padding:"10px 10px"}}>
                            <code style={{fontSize:11,color:"#96bf48",fontFamily:"'Courier New',monospace",
                              background:"#0a1a00",padding:"2px 7px",borderRadius:3}}>{v.shopify_variant}</code>
                          </td>
                          <td style={{padding:"10px 10px"}}>
                            <code style={{fontSize:11,color:"#ff6b35",fontFamily:"'Courier New',monospace",
                              background:"#1a0800",padding:"2px 7px",borderRadius:3}}>{v.printful_variant}</code>
                          </td>
                          <td style={{padding:"10px 10px"}}>
                            <code style={{fontSize:10,color:"#60a5fa",fontFamily:"'Courier New',monospace",
                              background:"#000d1a",padding:"2px 7px",borderRadius:3}}>
                              gid://shopify/ProductVariant/{v.shopify_variant}
                            </code>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })()}

            <Step n={1} title="Connect Printful to Shopify Store"
              desc="One-click sync — Printful auto-creates Shopify products and keeps inventory in sync.">
              <CodeBlock lang="SETUP STEPS" code={`1. Go to: https://www.printful.com/dashboard/store/connect
2. Choose "Shopify" → Enter your store URL: founders-uniform.myshopify.com
3. Authorize the Printful app in Shopify (it installs automatically)
4. In Printful → Stores → Your Store → Products → Add New Product:
   - Choose "T-Shirt" (Bella+Canvas 3001 recommended for quality)
   - Upload your design SVG files
   - Set variants: Black, White, Gold colorways
   - Set sizes: XS, S, M, L, XL, 2XL
   - Set retail prices: $42 Tee / $68 Hoodie / $34 Cap
5. Click "Submit to Store" — Printful creates Shopify products automatically
6. Copy the Variant IDs from Shopify Admin → Products → your product → Variants`}/>
            </Step>

            <Step n={2} title="Printful Webhook — Auto-fulfill on Order"
              desc="When a Shopify order comes in, Printful automatically picks it up and starts printing.">
              <CodeBlock lang="JS — pages/api/webhooks/printful.js" title="Printful Order Webhook" code={`// pages/api/webhooks/printful.js
// Receives order.created webhook from Shopify and forwards to Printful
// Printful also has its own Shopify app that does this automatically —
// this is for custom logic (e.g. order tagging, Slack notifications)

import crypto from "crypto";

export default async function handler(req, res) {
  // Verify webhook is from Shopify
  const hmac = req.headers["x-shopify-hmac-sha256"];
  const body = JSON.stringify(req.body);
  const hash = crypto
    .createHmac("sha256", process.env.SHOPIFY_WEBHOOK_SECRET)
    .update(body, "utf8")
    .digest("base64");

  if (hash !== hmac) return res.status(401).json({ error: "Unauthorized" });

  const order = req.body;

  // Tag order with "printful-queued" in Shopify
  await fetch(
    \`https://\${process.env.SHOPIFY_DOMAIN}/admin/api/2024-01/orders/\${order.id}.json\`,
    {
      method: "PUT",
      headers: {
        "X-Shopify-Access-Token": process.env.SHOPIFY_ADMIN_TOKEN,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        order: { id: order.id, tags: "printful-queued, founders-uniform" }
      }),
    }
  );

  // Send Slack notification (optional)
  if (process.env.SLACK_WEBHOOK_URL) {
    await fetch(process.env.SLACK_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: \`🚀 New Founders Uniform order! \${order.line_items.length} item(s) · $\${order.total_price}\`
      }),
    });
  }

  res.status(200).json({ received: true });
}`}/>
            </Step>
          </div>
        )}

        {/* ══════════════════ ENV CONFIG ══════════════════ */}
        {tab==="env"&&(
          <div>
            <div style={{marginBottom:28}}>
              <div style={{fontSize:11,fontWeight:700,color:G,letterSpacing:".14em",textTransform:"uppercase",marginBottom:6}}>Environment Variables</div>
              <div style={{fontSize:22,fontWeight:900,textTransform:"uppercase",color:C,marginBottom:8}}>Full .env Configuration</div>
              <div style={{fontSize:13,color:M,lineHeight:1.7}}>Every secret needed across all three integrations. Set these in Vercel → Project → Settings → Environment Variables.</div>
            </div>

            <Alert type="warn">🔒 Never commit these to git. Use <code style={{color:G}}>.env.local</code> for development. Vercel injects them at build time for production.</Alert>

            <CodeBlock lang=".env.local" title="Complete Environment Variables File" code={`# ─── SHOPIFY ──────────────────────────────────────────────────────────
# Storefront API (public-safe, goes in NEXT_PUBLIC_)
NEXT_PUBLIC_SHOPIFY_DOMAIN=founders-uniform.myshopify.com
NEXT_PUBLIC_SHOPIFY_STOREFRONT_TOKEN=shpat_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Admin API (server-only, never expose to client)
SHOPIFY_ADMIN_TOKEN=shpat_admin_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SHOPIFY_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# ─── PRINTFUL ─────────────────────────────────────────────────────────
PRINTFUL_API_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
PRINTFUL_STORE_ID=12345678

# ─── INSTAGRAM / META ─────────────────────────────────────────────────
INSTAGRAM_APP_ID=1234567890123456
INSTAGRAM_APP_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
INSTAGRAM_ACCESS_TOKEN=IGQVJxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
INSTAGRAM_BUSINESS_ACCOUNT_ID=17841400000000000

# ─── VERCEL (for token auto-refresh cron) ─────────────────────────────
VERCEL_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
VERCEL_PROJECT_ID=prj_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
CRON_SECRET=your-random-cron-secret-here

# ─── NOTIFICATIONS (optional) ─────────────────────────────────────────
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/xxx/xxx/xxx

# ─── REDIS (for UGC photo caching — optional but recommended) ─────────
UPSTASH_REDIS_REST_URL=https://your-redis.upstash.io
UPSTASH_REDIS_REST_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`}/>

            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginTop:8}}>
              {[{title:"Where to get each token",items:[["Shopify Storefront Token","Admin → Apps → Develop Apps → create app → Storefront API"],["Shopify Admin Token","Same app → Admin API integration → All permissions"],["Printful API Key","Printful Dashboard → Settings → API → Generate key"],["Instagram Access Token","developers.facebook.com → Your App → Instagram → Token Generator"],["Instagram Business ID","Instagram API → /me endpoint returns your business account ID"],["Vercel Token","vercel.com → Settings → Tokens → Create Token"]]},
               {title:"Vercel variable setup",items:[["production","Set all NEXT_PUBLIC_ and server vars"],["preview","Duplicate production vars for staging"],["development","Use .env.local (never committed to git)"],["NEXT_PUBLIC_ prefix","Client-safe: Shopify domain + storefront token only"],["No prefix","Server-only: Admin token, Printful key, IG secret"],["Encryption","Vercel encrypts all env vars at rest automatically"]]}].map((box,i)=>(
                <div key={i} style={{background:GR,border:"1px solid #2a2a2a",borderRadius:6,padding:18}}>
                  <div style={{fontSize:11,fontWeight:800,color:C,marginBottom:12,letterSpacing:".04em"}}>{box.title}</div>
                  {box.items.map(([k,v])=>(
                    <div key={k} style={{marginBottom:8}}>
                      <div style={{fontSize:10,fontWeight:700,color:G,fontFamily:"'Courier New',monospace",marginBottom:2}}>{k}</div>
                      <div style={{fontSize:11,color:M,lineHeight:1.4}}>{v}</div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══════════════════ LAUNCH CHECKLIST ══════════════════ */}
        {tab==="checklist"&&(
          <div>
            <div style={{marginBottom:28}}>
              <div style={{fontSize:11,fontWeight:700,color:"#34d399",letterSpacing:".14em",textTransform:"uppercase",marginBottom:6}}>Pre-Launch</div>
              <div style={{fontSize:22,fontWeight:900,textTransform:"uppercase",color:C,marginBottom:8}}>Launch Checklist</div>
              <div style={{fontSize:13,color:M,lineHeight:1.7}}>Everything that needs to be done before shop.foundersnest.io goes live. In order.</div>
            </div>

            {[{
              phase:"🏗️ Phase 1 — Shopify Setup",color:"#96bf48",
              items:["Create Shopify store at founders-uniform.myshopify.com","Add custom domain: shop.foundersnest.io","Install Printful app from Shopify App Store","Install Klaviyo (email flows) + Meta Pixel apps","Set up payment: Shopify Payments + PayPal","Configure shipping zones: US free over $75, International $12 flat","Set up abandoned cart email in Klaviyo (24h delay, 15% off offer)","Add Returns policy + Sizing guide pages"]
            },{
              phase:"🖨️ Phase 2 — Printful Products",color:"#ff6b35",
              items:["Upload Single Until Series B design SVG (4000×5000px, 300 DPI)","Create Tee variants: Black/Cream, White/Black, Gold/Black","Create Hoodie variants: Black/Cream, Gold/Black","Create Cap variants: Black, White","Set retail prices: Tee $42, Hoodie $68, Cap $34","Enable product sync to Shopify","Order 1 sample of each colorway before launching","Copy all Shopify Variant IDs into your product map"]
            },{
              phase:"📸 Phase 3 — Instagram UGC",color:"#e1306c",
              items:["Create Facebook Business Account if not already done","Create Meta App at developers.facebook.com","Connect Instagram Professional Account","Generate Long-Lived Access Token (60-day expiry)","Get Instagram Business Account ID (/me endpoint)","Deploy /api/ugc route to production","Test hashtag search returns results","Set up Vercel cron for 30-day token refresh","Post first 3 pieces of content with #FoundersUniform","DM 10 founder friends to post wearing the merch"]
            },{
              phase:"🛒 Phase 4 — Cart + Checkout",color:"#60a5fa",
              items:["Set NEXT_PUBLIC_SHOPIFY_STOREFRONT_TOKEN in Vercel","Test createCart() returns valid cart ID","Test addToCart() increments line items","Test removeFromCart() removes correctly","Verify checkoutUrl redirects to Shopify hosted checkout","Test full purchase flow with Shopify test mode card (4242 4242 4242 4242)","Disable test mode — go live","Set up Shopify order webhook to /api/webhooks/printful","Verify Slack notification fires on test order","Confirm Printful auto-fulfills test order"]
            },{
              phase:"🚀 Phase 5 — Launch",color:G,
              items:["Flip store from password-protected to live","Post launch on X/LinkedIn/Threads: 'The Founders Uniform is live'","Send launch email to FoundersNest subscriber list","Submit to Product Hunt (schedule for Tuesday 12:01am PT)","Post IG Reel wearing the merch at a laptop / conference","DM 20 founder friends with discount code LAUNCH20","Set up Meta Ads retargeting pixel on checkout page","Track Week 1 goal: 100 units sold @ ~$4,200 revenue"]
            }].map((phase,pi)=>(
              <div key={pi} style={{background:GR,border:"1px solid #2a2a2a",borderRadius:6,padding:20,marginBottom:12}}>
                <div style={{fontSize:13,fontWeight:800,color:phase.color,marginBottom:14,letterSpacing:".04em"}}>{phase.phase}</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}>
                  {phase.items.map((item,i)=>(
                    <label key={i} style={{display:"flex",alignItems:"flex-start",gap:8,cursor:"pointer"}}>
                      <input type="checkbox" style={{marginTop:2,accentColor:phase.color,flexShrink:0}}/>
                      <span style={{...sf,fontSize:11,color:M,lineHeight:1.5}}>{item}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}

            <div style={{background:`linear-gradient(135deg,#1a1200,#0a0a0a)`,border:`1px solid ${G}44`,borderRadius:6,padding:24,marginTop:16}}>
              <div style={{fontSize:14,fontWeight:900,color:G,marginBottom:8}}>💰 Revenue Projections</div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12}}>
                {[["Week 1","100 units","$4,200 gross","$1,680 net"],["Month 1","400 units","$16,800 gross","$6,720 net"],["Month 3","1,200 units","$50,400 gross","$20,160 net"],["Month 12","10,000+ units","$420K+ gross","$168K+ net"]].map(([p,u,g,n])=>(
                  <div key={p} style={{background:"rgba(0,0,0,.4)",borderRadius:6,padding:14,textAlign:"center"}}>
                    <div style={{...sf,fontSize:11,fontWeight:700,color:G,marginBottom:6}}>{p}</div>
                    <div style={{...sf,fontSize:10,color:M,marginBottom:2}}>{u}</div>
                    <div style={{...sf,fontSize:14,fontWeight:900,color:C}}>{g}</div>
                    <div style={{...sf,fontSize:10,color:"#34d399",marginTop:2}}>{n} after Printful</div>
                  </div>
                ))}
              </div>
              <div style={{...sf,fontSize:10,color:M,marginTop:12}}>*Net margin ~40% after Printful base cost + Shopify fees. Scales with volume discounts.</div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
