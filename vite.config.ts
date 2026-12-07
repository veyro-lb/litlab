import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';
import type {Plugin} from 'vite';
import type {Lesson, Question} from './src/biology/learning/lesson-contract';

function practiceIndex(): Plugin {
  const moduleId = 'virtual:biolab-practice-index';
  const resolvedId = '\0' + moduleId;
  const directory = new URL('./src/biology/learning/', import.meta.url);
  const catalogPath = fileURLToPath(new URL('catalog.json', directory));

  return {
    name: 'biolab-practice-index',
    resolveId(id) {
      if (id === moduleId) return resolvedId;
    },
    load(id) {
      if (id !== resolvedId) return;
      this.addWatchFile(catalogPath);
      const catalog: Record<string, {path: string}> = JSON.parse(readFileSync(catalogPath, 'utf8'));
      const index: Record<string, Partial<Record<Question['paper'], {SL: number; HL: number}>>> = {};

      for (const {path} of Object.values(catalog)) {
        const lessonPath = fileURLToPath(new URL(path, directory));
        this.addWatchFile(lessonPath);
        const lesson: Lesson = JSON.parse(readFileSync(lessonPath, 'utf8'));
        const counts: typeof index[string] = {};
        for (const question of lesson.questions) {
          if (!question.options?.length && !question.markingPoints?.length) continue;
          const count = counts[question.paper] ??= {SL: 0, HL: 0};
          if (question.level === 'shared') count.SL++;
          count.HL++;
        }
        index[lesson.topicId] = counts;
      }
      return `export default ${JSON.stringify(index)};`;
    },
    handleHotUpdate({file, modules, server}) {
      if (file !== catalogPath && !file.endsWith('/lesson.json')) return;
      const indexModule = server.moduleGraph.getModuleById(resolvedId);
      if (indexModule) return [...modules, indexModule];
    },
  };
}

function resourcePages(): Plugin {
  const origin='https://www.ibdplabs.com';
  const pages=[
    {path:'/english/books/the-worlds-wife',title:"The World's Wife — Carol Ann Duffy | LitLab",description:"IB English study guide to Carol Ann Duffy's The World's Wife: poetry analysis, themes, literary techniques and Paper 2 connections."},
    {path:'/biology/a1-1-water/cheat-sheet',title:'A1.1 Water Cheat Sheet | BioLab',description:'IB Biology A1.1 Water revision cheat sheet for SL and HL, including hydrogen bonding and the properties of water.'}
  ];
  const escape=(s:string)=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  return {name:'ibdplabs-resource-pages',enforce:'post',generateBundle(_options,bundle){
    const entry=bundle['index.html'];if(!entry||entry.type!=='asset')return;
    const html=String(entry.source);
    for(const page of pages){
      const canonical=origin+page.path;
      const body=html.replace(/<title>[^<]*<\/title>/, '<title>'+escape(page.title)+'</title>').replace(/<meta name="description"[^>]*>/,'<meta name="description" content="'+escape(page.description)+'" />').replace('</head>','<link rel="canonical" href="'+canonical+'" /></head>').replace('<div id="root"></div>','<div id="root"><main><h1>'+escape(page.title)+'</h1><p>'+escape(page.description)+'</p><a href="/">IBDPLabs home</a></main></div>');
      this.emitFile({type:'asset',fileName:page.path.slice(1)+'/index.html',source:body});
    }
    this.emitFile({type:'asset',fileName:'sitemap.xml',source:'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/',...pages.map(p=>p.path)].map(path=>'<url><loc>'+origin+path+'</loc></url>').join('')+'</urlset>'});
    this.emitFile({type:'asset',fileName:'robots.txt',source:'User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n'});
  }};
}

export default defineConfig({plugins: [react(), practiceIndex(), resourcePages()], base: '/'});
