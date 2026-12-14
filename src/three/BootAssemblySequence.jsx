import { frameHomeKeyboard } from './homeCamera'
import { useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import gsap from 'gsap'

// Start each rigid layer above the frame. Ease through the approach and
// compress the last few millimetres into a single contact beat.
function land(timeline, part, seatedY, start, duration) {
  gsap.set(part, { visible: false })
  gsap.set(part.position, { y: seatedY + 8 })
  timeline.set(part, { visible: true }, start)
    .to(part.position, { y: seatedY + .14, duration: duration * .82, ease: 'power2.out' }, start)
    .to(part.position, { y: seatedY, duration: duration * .18, ease: 'sine.inOut' }, start + duration * .82)
}

export default function BootAssemblySequence({bootRefs,onComplete,onProgress,onReady,skipRef}){

  const view=useRef({settle:0})
  useFrame(({size,camera})=>{
    frameHomeKeyboard(camera, size, view.current.settle)
  })

  useLayoutEffect(()=>{
    const {layers,groupRef,keyMeshRefs,underglowMeshRef,streamOpacityRef}=bootRefs
    const parts=Object.fromEntries(layers.current.children.map(part=>[part.name,part]))
    const caps=[...keyMeshRefs.values()].sort((a,b)=>a.position.x-b.position.x)
    const casters=[]
    groupRef.current.traverse(object=>{
      if(object.isMesh && !object.castShadow){
        casters.push(object)
        object.castShadow=true
      }
    })
    const glow=underglowMeshRef.current.material
    const viewState=view.current
    viewState.settle=0
    gsap.set(glow,{opacity:0})


    const tl=gsap.timeline({
      defaults:{ease:'power2.inOut'},
      onUpdate(){onProgress?.(this.progress(),this.currentLabel())},
      onComplete(){
        streamOpacityRef.current=1
        localStorage.setItem('typebattle_visited','1')
        onComplete?.()
      }
    })

    tl.addLabel('Base',0)
    land(tl,parts.case,0,0,.92)
    const stages=[
      ['foam','Case foam',1.05,.93],
      ['board','Circuit board',2.12,1.05],
      ['plate','Mounting plate',3.19,.83],
      ['switches','Switches',4.08,1.15],
    ]
    for(const [part,label,start,duration] of stages){
      tl.addLabel(label,start)
      land(tl,parts[part],0,start,duration)
    }
    tl.addLabel('Keycaps',5.31)
    caps.forEach(({groupRef,position,keycapRef},index)=>{
      land(tl,groupRef.current,position.y,5.31,1.82)
      const sweep=5.83+index/caps.length*.85
      tl.to(keycapRef.current,{emissiveIntensity:.56,duration:.16},sweep)
        .to(keycapRef.current,{emissiveIntensity:0,duration:.38},sweep+.16)
    })
    tl.addLabel('Power on',7.13)
      .to(glow,{opacity:.85,duration:.65},'Power on')
      .to(viewState,{settle:1,duration:10,ease:'sine.inOut'},0)
    gsap.set(groupRef.current,{visible:true})
    onReady?.()
    if(skipRef) skipRef.current={skip:()=>tl.progress(1)}
    return ()=>{
      tl.kill()
      casters.forEach(mesh=>{mesh.castShadow=false})
      if(skipRef) skipRef.current=null
    }
  },[bootRefs,skipRef]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}
