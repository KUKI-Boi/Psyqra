import { useLayoutEffect, useMemo, useRef } from 'react'
import { RoundedBox } from '@react-three/drei'
import { CanvasTexture, Matrix4, Path, Shape, SRGBColorSpace } from 'three'
import { KEY_POSITIONS, KEYBOARD_WIDTH as W, KEYBOARD_DEPTH as D } from './keyboardLayout'

const keys = Object.values(KEY_POSITIONS)
const center = D/2

function outline(width,depth,r=.1) {
  const x=width/2, y=depth/2
  const s=new Shape()
  s.moveTo(-x+r,-y)
  s.lineTo(x-r,-y)
  s.quadraticCurveTo(x,-y,x,-y+r)
  s.lineTo(x,y-r)
  s.quadraticCurveTo(x,y,x-r,y)
  s.lineTo(-x+r,y)
  s.quadraticCurveTo(-x,y,-x,y-r)
  s.lineTo(-x,-y+r)
  s.quadraticCurveTo(-x,-y,-x+r,-y)
  return s
}

function cutouts() {
  const sheet=outline(W-.42,D-.42)
  for(const {x,z} of keys){
    const hole=new Path()
    const y=center-z, r=.315
    hole.moveTo(x-r,y-r)
    hole.lineTo(x-r,y+r)
    hole.lineTo(x+r,y+r)
    hole.lineTo(x+r,y-r)
    hole.closePath()
    sheet.holes.push(hole)
  }
  return sheet
}

const rim=outline(W,D,.18)
rim.holes.push(outline(W-.36,D-.36))
const sheet=cutouts()
const extrusion={depth:.075,bevelEnabled:false}
const wall={depth:.37,bevelEnabled:false}

// Draw copper traces and plated pads in the same coordinates as the switches.
function circuit(){
  const canvas=document.createElement('canvas')
  canvas.width=2048
  canvas.height=Math.round(2048*D/W)
  const ctx=canvas.getContext('2d')
  ctx.scale(canvas.width/W,canvas.height/D)
  ctx.fillStyle='#104644'
  ctx.fillRect(0,0,W,D)
  ctx.translate(W/2,0)
  for(const {x,z,row} of keys){
    ctx.strokeStyle='#418b7b'
    ctx.lineWidth=.014
    ctx.beginPath()
    ctx.moveTo(x-.19,z)
    ctx.lineTo(x-.19,z+.18)
    ctx.lineTo(x,z+.37)
    ctx.lineTo(row*.05,z+.37)
    ctx.lineTo(row*.05,D)
    ctx.stroke()
    for(const dx of [-.19,0,.19]){
      ctx.fillStyle=dx ? '#eab968':'#07181a'
      ctx.beginPath()
      ctx.arc(x+dx,z,dx ? .065:.09,0,Math.PI*2)
      ctx.fill()
    }
    ctx.strokeStyle='#80bca8'
    ctx.strokeRect(x-.31,z-.28,.62,.56)
  }
  const texture=new CanvasTexture(canvas)
  texture.colorSpace=SRGBColorSpace
  texture.anisotropy=8
  return texture
}

// Each repeated switch part uses one draw call for the entire board.
function Part({size,y,color,offset=0}){
  const mesh=useRef()
  useLayoutEffect(()=>{
    const matrix=new Matrix4()
    keys.forEach(({x,z},i)=>mesh.current.setMatrixAt(i,matrix.makeTranslation(x+offset,y,z)))
    mesh.current.instanceMatrix.needsUpdate=true
  },[offset,y])
  return <instancedMesh ref={mesh} args={[null,null,keys.length]}>
    <boxGeometry args={size}/>
    <meshStandardMaterial color={color} roughness={.44}/>
  </instancedMesh>
}

export default function KeyboardLayers({layers,bootMode}){
  const pcb=useMemo(()=>bootMode ? circuit() : null,[bootMode])
  useLayoutEffect(()=>()=>pcb?.dispose(),[pcb])
  return <group ref={layers}>
    <group name="case">
      <mesh rotation-x={-Math.PI/2} position={[0,0,center]}>
        <extrudeGeometry args={[rim,wall]}/>
        <meshStandardMaterial color="#525974" metalness={.38}/>
      </mesh>
      <RoundedBox args={[W-.12,.19,D-.12]} radius={.08} position={[0,-.125,center]}>
        <meshStandardMaterial color="#22253b" metalness={.4}/>
      </RoundedBox>
      {[-1,1].flatMap(i=>[-1,1].map(j=>
        <mesh key={i+','+j} position={[i*(W/2-.3),.125,center+j*(center-.3)]}>
          <cylinderGeometry args={[.075,.09,.25,16]}/>
          <meshStandardMaterial color="#d4ac71"/>
        </mesh>))}
    </group>
    <group name="foam">
      <mesh rotation-x={-Math.PI/2} position={[0,.035,center]}>
        <extrudeGeometry args={[sheet,extrusion]}/>
        <meshStandardMaterial color="#343446" roughness={1}/>
      </mesh>
    </group>
    <group name="board">
      <mesh position={[0,.145,center]}>
        <boxGeometry args={[W-.43,.065,D-.43]}/>
        <meshStandardMaterial color="#0f3535"/>
      </mesh>
      {pcb && <mesh rotation-x={-Math.PI/2} position={[0,.18,center]}>
        <planeGeometry args={[W-.43,D-.43]}/>
        <meshBasicMaterial map={pcb}/>
      </mesh>}
    </group>
    <group name="plate">
      <mesh rotation-x={-Math.PI/2} position={[0,.30,center]}>
        <extrudeGeometry args={[sheet,extrusion]}/>
        <meshStandardMaterial color="#414461" metalness={.3}/>
      </mesh>
    </group>
    <group name="switches">
      <Part y={.29} size={[.56,.22,.56]} color="#26263b"/>
      <Part y={.40} size={[.69,.06,.69]} color="#767797"/>
      <Part y={.46} size={[.55,.09,.55]} color="#464661"/>
      <Part y={.51} size={[.38,.05,.38]} color="#211e37"/>
      <Part y={.55} size={[.26,.14,.082]} color="#ab80ff"/>
      <Part y={.55} size={[.082,.14,.26]} color="#ab80ff"/>
      {bootMode && [-.19,.19].map(x=><Part key={x} offset={x} y={.13} size={[.036,.12,.036]} color="#ecbb6e"/>)}
    </group>
  </group>
}
