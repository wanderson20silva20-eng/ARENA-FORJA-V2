// Renderizador 3D (Three.js) para os lutadores nas fases de VS, batalha e vitória.
// A cena é transparente e fica entre o fundo 2D (arena) e a camada 2D de efeitos.
// Mapeamento: pixels da tela (540x960) -> mundo 3D, com os pés no piso (y = 0).

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const LARG = 540;
const ALT = 960;
const CHAO = 642;            // linha do chão da batalha em pixels (igual ao 2D)
const DIST_CAMERA = 4.6;     // distância da câmera ao plano z = 0
const FOV = 45;
const PPU = ALT / (2 * DIST_CAMERA * Math.tan((FOV * Math.PI) / 360)); // pixels por unidade no plano z = 0
const CAM_Y = (CHAO - ALT / 2) / PPU;
const MODELO_ALTURA = 1.975; // altura do boneco em unidades com escala 1
const MODELO_PE = 0.155;     // quanto o ponto mais baixo do boneco fica abaixo da origem

export class Scene3D {
  constructor() {
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.chars = { campeao: null, desafiante: null };
    this.ready = false;
  }

  init(canvas) {
    if (this.ready) return;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.setSize(LARG, ALT, false);
    this.renderer.setClearColor(0x000000, 0); // fundo 2D aparece atrás
    this.renderer.shadowMap.enabled = true;

    this.scene = new THREE.Scene(); // sem background: a arena 2D é o fundo

    this.camera = new THREE.PerspectiveCamera(FOV, LARG / ALT, 0.1, 100);
    this.camera.position.set(0, CAM_Y, DIST_CAMERA);
    this.camera.lookAt(0, CAM_Y, 0);

    const amb = new THREE.AmbientLight(0xffffff, 0.65);
    this.scene.add(amb);
    const dir = new THREE.DirectionalLight(0xfff2dc, 1.3);
    dir.position.set(1.5, 4, 3);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.left = -4;
    dir.shadow.camera.right = 4;
    dir.shadow.camera.top = 4;
    dir.shadow.camera.bottom = -4;
    dir.shadow.camera.near = 0.5;
    dir.shadow.camera.far = 15;
    dir.shadow.bias = -0.002;
    this.scene.add(dir);
    const rim = new THREE.DirectionalLight(0x9cb4ff, 0.8);
    rim.position.set(-3, 2.5, -2);
    this.scene.add(rim);

    // Piso invisível: só projeta as sombras de contato sobre a arena 2D.
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 20),
      new THREE.ShadowMaterial({ opacity: 0.38 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    this.chars.campeao = this._buildChar(0x8b5cf6);
    this.chars.desafiante = this._buildChar(0xff4d3a);
    this.scene.add(this.chars.campeao.group);
    this.scene.add(this.chars.desafiante.group);

    this.ready = true;
  }

  _buildChar(color) {
    const g = new THREE.Group();
    const matBody = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1 });
    const matSkin = new THREE.MeshStandardMaterial({ color: 0xf0c39a, roughness: 0.7 });
    const matArmor = new THREE.MeshStandardMaterial({ color: 0x3a2a5c, roughness: 0.5, metalness: 0.3 });
    const matSword = new THREE.MeshStandardMaterial({ color: 0xcfd6e6, roughness: 0.2, metalness: 0.9 });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.5, 8, 16), matArmor);
    torso.position.y = 1.0; torso.castShadow = true; g.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), matSkin);
    head.position.y = 1.6; head.castShadow = true; g.add(head);

    // braço direito
    const armR = new THREE.Group(); armR.position.set(0.32, 1.35, 0); g.add(armR);
    const upperR = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.32, 6, 12), matBody);
    upperR.position.y = -0.18; upperR.castShadow = true; armR.add(upperR);
    const forearmR = new THREE.Group(); forearmR.position.y = -0.36; armR.add(forearmR);
    const lowerR = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.3, 6, 12), matBody);
    lowerR.position.y = -0.16; lowerR.castShadow = true; forearmR.add(lowerR);
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 0.02), matSword);
    sword.position.y = -0.6; sword.castShadow = true; forearmR.add(sword);

    // braço esquerdo
    const armL = new THREE.Group(); armL.position.set(-0.32, 1.35, 0); g.add(armL);
    const upperL = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.32, 6, 12), matBody);
    upperL.position.y = -0.18; upperL.castShadow = true; armL.add(upperL);
    const forearmL = new THREE.Group(); forearmL.position.y = -0.36; armL.add(forearmL);
    const lowerL = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.3, 6, 12), matBody);
    lowerL.position.y = -0.16; lowerL.castShadow = true; forearmL.add(lowerL);

    // pernas
    const legR = new THREE.Group(); legR.position.set(0.12, 0.7, 0); g.add(legR);
    const thighR = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.35, 6, 12), matArmor);
    thighR.position.y = -0.2; thighR.castShadow = true; legR.add(thighR);
    const shinR = new THREE.Group(); shinR.position.y = -0.4; legR.add(shinR);
    const calfR = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.35, 6, 12), matArmor);
    calfR.position.y = -0.2; calfR.castShadow = true; shinR.add(calfR);

    const legL = new THREE.Group(); legL.position.set(-0.12, 0.7, 0); g.add(legL);
    const thighL = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.35, 6, 12), matArmor);
    thighL.position.y = -0.2; thighL.castShadow = true; legL.add(thighL);
    const shinL = new THREE.Group(); shinL.position.y = -0.4; legL.add(shinL);
    const calfL = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.35, 6, 12), matArmor);
    calfL.position.y = -0.2; calfL.castShadow = true; shinL.add(calfL);

    return {
      group: g, torso, head,
      armR, forearmR, armL, forearmL,
      legR, shinR, legL, shinL
    };
  }

  // state: { x, y, h (altura em px), dir, tilt, jump, ataque, ataqueDur, andando, t, pose }
  setChar(side, state) {
    const c = this.chars[side];
    if (!c) return;
    const hpx = state.h || 160;
    const s = hpx / PPU / MODELO_ALTURA;
    c.group.scale.set(s, s, s);

    const dir = state.dir || (side === 'campeao' ? 1 : -1);
    const morta = state.pose === 'morta';

    // tela -> mundo: x em px, y (pés) em px; pés no piso y = 0
    c.group.position.x = ((state.x || LARG / 2) - LARG / 2) / PPU;
    c.group.position.z = (((state.y || CHAO) + 4) - CHAO) / PPU;
    c.group.position.y = MODELO_PE * s + (-(state.jump || 0)) / PPU;

    c.group.rotation.y = dir < 0 ? Math.PI : 0;
    if (morta) {
      c.group.rotation.z = (dir > 0 ? 1 : -1) * 1.35;
      c.group.position.y = MODELO_PE * s + 0.12 * s;
    } else {
      c.group.rotation.z = (state.tilt || 0) * 0.6;
    }

    // ataque: braço direito levanta e corta
    const atk = state.ataque || 0;
    if (atk > 0) {
      const phase = 1 - atk / (state.ataqueDur || 0.5);
      let armAngle, foreAngle;
      if (phase < 0.25) {
        const p = phase / 0.25;
        armAngle = -0.3 - p * 1.2;
        foreAngle = 0.2 + p * 0.6;
      } else if (phase < 0.55) {
        const p = (phase - 0.25) / 0.3;
        armAngle = -1.5 + p * 2.6;
        foreAngle = 0.8 - p * 1.4;
      } else {
        const p = (phase - 0.55) / 0.45;
        armAngle = 1.1 * (1 - p);
        foreAngle = -0.6 * (1 - p);
      }
      c.armR.rotation.z = armAngle;
      c.forearmR.rotation.z = foreAngle;
    } else {
      const idle = state.t || 0;
      c.armR.rotation.z = Math.sin(idle * 2) * 0.05;
      c.forearmR.rotation.z = 0.1 + Math.sin(idle * 2 + 1) * 0.05;
      c.armL.rotation.z = -Math.sin(idle * 2) * 0.05;
      c.forearmL.rotation.z = -0.1 + Math.sin(idle * 2 + 1) * 0.05;
    }

    // pernas: andando ou parado
    if (state.andando) {
      const t = state.t || 0;
      c.legR.rotation.x = Math.sin(t * 6) * 0.2;
      c.shinR.rotation.x = Math.max(0, Math.sin(t * 6)) * 0.3;
      c.legL.rotation.x = -Math.sin(t * 6) * 0.2;
      c.shinL.rotation.x = Math.max(0, -Math.sin(t * 6)) * 0.3;
    } else {
      c.legR.rotation.x = Math.sin((state.t || 0) * 1.5) * 0.03;
      c.legL.rotation.x = -Math.sin((state.t || 0) * 1.5) * 0.03;
      c.shinR.rotation.x = 0;
      c.shinL.rotation.x = 0;
    }
  }

  render() {
    if (!this.ready) return;
    this.renderer.render(this.scene, this.camera);
  }

  resize(w, h) {
    if (!this.ready) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
}
