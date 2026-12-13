const canvas = document.querySelector('#landingHqCanvas');
const fallback = document.querySelector('.hq-fallback');
const status = document.querySelector('.preview-label span:last-child');

if (canvas) {
  try {
    const THREE = await import('./node_modules/three/build/three.module.js');
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#c9d1c2');
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    let angle = Math.PI * 0.25;
    let distance = 20;
    const target = new THREE.Vector3(0, 0, 0);
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    scene.add(new THREE.HemisphereLight('#f7f4e8', '#66766b', 2.4));
    const sun = new THREE.DirectionalLight('#fff0cf', 3.2);
    sun.position.set(-9, 17, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(sun);

    const palette = ['#d2c59f', '#aab8a7', '#bd8066', '#8fa7a1', '#c7b77e', '#a9a58b', '#c2a18c', '#8caa89', '#9aabba', '#82948d'];
    const rooms = [
      {name:'EXECUTIVE',x:-5.6,z:3.4,color:palette[0]}, {name:'FINANCE',x:-1.85,z:3.4,color:palette[1]},
      {name:'MARKETING',x:1.85,z:3.4,color:palette[2]}, {name:'SALES',x:5.6,z:3.4,color:palette[3]},
      {name:'CUSTOMERS',x:-5.6,z:0,color:palette[4]}, {name:'OPERATIONS',x:-1.85,z:0,color:palette[5]},
      {name:'PEOPLE',x:1.85,z:0,color:palette[6],unavailable:true}, {name:'INVENTORY',x:5.6,z:0,color:palette[7]},
      {name:'ANALYTICS',x:-3.7,z:-3.4,color:palette[8]}, {name:'IT & TECH',x:3.7,z:-3.4,color:palette[9]}
    ];
    const makeBox = (x,y,z,w,h,d,color,material={}) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), new THREE.MeshStandardMaterial({color,roughness:0.82,...material}));
      mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; scene.add(mesh); return mesh;
    };
    makeBox(0,-0.38,0,16.5,0.34,10.5,'#89978d');
    makeBox(0,-0.18,0,15.8,0.08,9.8,'#b9c4b6',{roughness:0.96});
    for (const [index, room] of rooms.entries()) {
      const color = new THREE.Color(room.color);
      makeBox(room.x,0,room.z,3.35,0.15,2.72,color);
      const wallMat = new THREE.MeshStandardMaterial({color:'#e4e3d6',roughness:0.9});
      for (const [wx,wz,ww,wd] of [[room.x,room.z-1.26,3.35,.12],[room.x-1.62,room.z,.12,2.55],[room.x+1.62,room.z,.12,2.55]]) {
        const wall=new THREE.Mesh(new THREE.BoxGeometry(ww,1.12,wd),wallMat);
        wall.position.set(wx,.62,wz);wall.castShadow=true;wall.receiveShadow=true;scene.add(wall);
      }
      makeBox(room.x,1.27,room.z-1.2,2.8,.1,.12,'#52665a');
      makeBox(room.x-1.17,.13,room.z+0.87,.32,.17,.24,index===2||index===6?'#b75e45':'#d2ac62');
      addRoomLabel(room, index + 1);
    }
    const courtyard = new THREE.Mesh(new THREE.PlaneGeometry(16.4,10.4), new THREE.MeshStandardMaterial({color:'#cbd3c4',roughness:1,side:THREE.DoubleSide}));
    courtyard.rotation.x=-Math.PI/2;courtyard.position.y=-.2;scene.add(courtyard);
    const grid = new THREE.GridHelper(16,16,'#718477','#aebcaf');grid.position.y=-.14;grid.material.transparent=true;grid.material.opacity=.34;scene.add(grid);

    function addRoomLabel(room, number) {
      const signCanvas = document.createElement('canvas');
      signCanvas.width = 512;
      signCanvas.height = 128;
      const context = signCanvas.getContext('2d');
      context.fillStyle = room.unavailable ? '#ece8db' : '#20382f';
      context.fillRect(0, 0, signCanvas.width, signCanvas.height);
      context.strokeStyle = room.unavailable ? '#927a52' : '#d7bb77';
      context.lineWidth = 6;
      context.strokeRect(3, 3, signCanvas.width - 6, signCanvas.height - 6);
      context.fillStyle = room.unavailable ? '#65583f' : '#efc66d';
      context.font = '700 32px Arial, sans-serif';
      context.fillText(String(number).padStart(2, '0'), 18, 78);
      context.fillStyle = room.unavailable ? '#65583f' : '#f7f5eb';
      context.font = '700 42px Arial, sans-serif';
      context.fillText(room.name, 95, 77, 390);
      if (room.unavailable) {
        context.font = '600 18px Arial, sans-serif';
        context.fillText('NOT CONNECTED', 96, 108);
      }
      const texture = new THREE.CanvasTexture(signCanvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.55, .61), material);
      sign.position.set(room.x, .52, room.z + 1.31);
      scene.add(sign);
    }

    const render = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      renderer.setSize(rect.width,rect.height,false);
      camera.aspect=rect.width/rect.height;camera.updateProjectionMatrix();
      camera.position.set(Math.sin(angle)*distance, distance*.78, Math.cos(angle)*distance);
      camera.lookAt(target);renderer.render(scene,camera);
    };
    const resizeObserver = new ResizeObserver(render);resizeObserver.observe(canvas);
    render();
    let pointer = null;
    canvas.addEventListener('pointerdown',event=>{pointer={id:event.pointerId,x:event.clientX};canvas.setPointerCapture(event.pointerId);});
    canvas.addEventListener('pointermove',event=>{if(!pointer||pointer.id!==event.pointerId)return;angle+=(event.clientX-pointer.x)*.008;pointer.x=event.clientX;render();});
    canvas.addEventListener('pointerup',()=>{pointer=null;});
    canvas.addEventListener('pointercancel',()=>{pointer=null;});
    canvas.addEventListener('wheel',event=>{event.preventDefault();distance=Math.max(14,Math.min(26,distance+event.deltaY*.012));render();},{passive:false});
    canvas.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){angle+=(event.key==='ArrowLeft'?-1:1)*.12;render();event.preventDefault();}});
    document.querySelectorAll('[data-hq-turn]').forEach(button=>button.addEventListener('click',()=>{angle+=Number(button.dataset.hqTurn)*.22;render();}));
    document.querySelector('[data-hq-reset]')?.addEventListener('click',()=>{angle=Math.PI*.25;distance=20;render();});
  } catch (error) {
    canvas.hidden = true;
    if (fallback) fallback.style.display = 'grid';
    if (status) status.textContent = 'STATIC DIRECTORY · 3D PREVIEW UNAVAILABLE';
  }
}
