import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

function siteUrl(value:string){
  const url=URL.canParse(value)?new URL(value):null
  if(!url||!/^https?:\/\//i.test(value)||url.username||url.password||url.search||url.hash)
    throw new Error('SITE_URL must be a full http or https address with no login, query or hash, for example https://example.com/studio')
  return url.href.replace(/\/*$/,'/')
}

// Link previews need absolute URLs, and the domain is known only at build time.
function linkPreview():Plugin{
  let site=''
  return {
    name:'vellune-link-preview',
    apply:'build',
    configResolved(config){
      const value=process.env.SITE_URL?.trim()
      if(value)site=siteUrl(value)
      else config.logger.info('SITE_URL is not set. The build omits the canonical URL and the link preview image.')
    },
    transformIndexHtml(){
      if(!site)return
      const image=site+'preview.jpg'
      const meta=(key:'property'|'name',name:string,content:string)=>({tag:'meta',attrs:{[key]:name,content}})
      return [
        {tag:'link',attrs:{rel:'canonical',href:site}},
        meta('property','og:url',site),
        meta('property','og:image',image),
        meta('property','og:image:width','1200'),
        meta('property','og:image:height','630'),
        meta('property','og:image:alt','A watch with a green open heart dial in the Vellune studio'),
        meta('name','twitter:image',image)
      ]
    }
  }
}

// A stylesheet in the head blocks the first paint. After the splash it blocks only the app script.
function splashFirst():Plugin{
  return {
    name:'vellune-splash-first',
    apply:'build',
    transformIndexHtml:{order:'post',handler(html){
      const styles:string[]=[]
      const rest=html.replace(/\s*<link rel="stylesheet"[^>]*>/g,tag=>{styles.push(tag.trim());return ''})
      return rest.replace('</body>',()=>styles.join('')+'</body>')
    }}
  }
}

export default defineConfig({plugins:[react(),linkPreview(),splashFirst()]})
