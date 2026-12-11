import {useEffect,useState,lazy,Suspense} from 'react';
import Background from './Background';
import Strategy from './Strategy';
import Approach1 from './Approach1';
import Approach2 from './Approach2';
const Final=lazy(()=>import('./Final'));
import {Menu,X} from 'lucide-react';
import {Button} from './components/ui/button';
const chapters=['Home','Background','Strategy','Approach 1','Approach 2','Final'] as const;
type Chapter=typeof chapters[number];
const descriptions:Record<Exclude<Chapter,'Home'>,{title:string;body:string}>={
Background:{title:'A place to pause. A right to belong.',body:'Privacy Without Isolation explores a question at the intersection of care and public space: how can a breastfeeding space offer privacy while keeping women and children connected to the life around them?'},
Strategy:{title:'Privacy as a gradient.',body:'The project frames privacy as a spectrum. Landscape, shelter, orientation, and filtered views become tools for exploring comfort and connection within a shared public setting.'},
'Approach 1':{title:'Shelter within the landscape.',body:'An exploration of curved surfaces and sheltered edges, considering how a small architectural intervention can create a sense of enclosure within an open park.'},
'Approach 2':{title:'An open, filtered threshold.',body:'An exploration of permeable screens and shared shelter, considering how visibility and enclosure can be balanced around spaces of care.'},
Final:{title:'Privacy without isolation.',body:'An experimental study: computational exploration of safe breastfeeding spaces for women and children. Callista Fritzie Christianto and Anastasia Maurina.'}
};
export default function App(){
const chapterFromHash=()=>chapters.find(chapter=>'#'+chapter.toLowerCase().replaceAll(' ','-')===window.location.hash)??'Home';
const [active,setActive]=useState<Chapter>(chapterFromHash);
useEffect(()=>{const sync=()=>setActive(chapterFromHash());window.addEventListener('hashchange',sync);return ()=>window.removeEventListener('hashchange',sync);},[]); const [open,setOpen]=useState(false);
function navigate(chapter:Chapter){window.location.hash=chapter.toLowerCase().replaceAll(' ','-');setActive(chapter);setOpen(false);window.scrollTo({top:0,behavior:'smooth'});}
return <main className="site-shell">
<header className="site-header"><a className="exhibition" href="#home" onClick={()=>navigate('Home')}>Pameran (Ruang Aman): Intervensi Spasial untuk Semua | 8 Tahun Ibu Arsitek</a>
<nav aria-label="Main navigation" className="desktop-nav">{chapters.map(chapter=><Button key={chapter} variant={active===chapter?'default':'ghost'} asChild><a href={'#'+chapter.toLowerCase().replaceAll(' ','-')} aria-current={active===chapter?'page':undefined} onClick={()=>navigate(chapter)}>{chapter}</a></Button>)}</nav>
<Button className="mobile-toggle" variant="ghost" size="icon" aria-label={open?'Close navigation':'Open navigation'} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</Button>
</header>
{open&&<nav className="mobile-nav" aria-label="Mobile navigation">{chapters.map(chapter=><Button key={chapter} variant={active===chapter?'default':'ghost'} onClick={()=>navigate(chapter)}>{chapter}</Button>)}</nav>}
{active==='Home'?<section id="home" className="hero" aria-labelledby="hero-title"><img className="hero-image" src="/park.jpg" alt="A tree-lined public park with curved timber shelters, winding paths, and families spending time together"/><div className="hero-shade"/><div className="hero-copy"><h1 id="hero-title"><span>PRIVACY</span><span className="without">WITHOUT</span><span>ISOLATION</span></h1><p className="subtitle">An Experimental Study: Computational Exploration of Safe Breastfeeding Spaces for Women and Children</p><p className="authors">Callista Fritzie Christianto | Anastasia Maurina</p></div></section>:active==='Background'?<Background/>:active==='Strategy'?<Strategy/>:active==='Approach 1'?<Approach1/>:active==='Approach 2'?<Approach2/>:active==='Final'?<Suspense fallback={<div className='final-placeholder'>Loading final 3D preview…</div>}><Final/></Suspense>:<section className="chapter" aria-labelledby="chapter-title"><div className="chapter-copy"><p className="eyebrow">{active}</p><h1 id="chapter-title">{descriptions['Final'].title}</h1><p>{descriptions['Final'].body}</p><p className="editorial-note">Project overview · Detailed research materials to be added.</p><div className="chapter-controls"><Button variant="ghost" onClick={()=>navigate(chapters[chapters.indexOf(active)-1])}>Previous</Button>{active!=='Final'&&<Button onClick={()=>navigate(chapters[chapters.indexOf(active)+1])}>Next chapter</Button>}</div></div><img src="/park.jpg" alt="Landscape and timber shelter concept from the project reference"/></section>}
</main>}
