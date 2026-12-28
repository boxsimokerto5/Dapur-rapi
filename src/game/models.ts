import * as THREE from 'three';
import { KitchenItemType } from './types';
import { ProceduralTextureBank } from './textures';

export const COMPARTMENT_WIDTH = 2.76;
export const COMPARTMENT_HEIGHT = 1.88;
export const COMPARTMENT_DEPTH = 1.38;
export const BOARD_THICKNESS = 0.14;
export const SLOT_SPACING_X = 0.84;
export const FRONT_Z = 0.24;
export const BACK_Z = -0.34;
export const COLUMN_GAP = 0.22;

export class KitchenModelFactory {
  private textures: ProceduralTextureBank;
  private isSoftwareGl: boolean;
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private sharedShadowGeo: THREE.PlaneGeometry;
  private sharedShadowMat: THREE.MeshBasicMaterial;
  private backMaterialMap = new Map<THREE.Material, THREE.Material>();

  constructor(textures: ProceduralTextureBank, isSoftwareGl: boolean) {
    this.textures = textures;
    this.isSoftwareGl = isSoftwareGl;
    this.sharedShadowGeo = new THREE.PlaneGeometry(0.88, 0.58);
    this.sharedShadowGeo.rotateX(-Math.PI / 2);
    this.geometries.push(this.sharedShadowGeo);

    this.sharedShadowMat = new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    });
    this.materials.push(this.sharedShadowMat);
  }

  private trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.geometries.push(geo);
    return geo;
  }

  private makePhysicalMat(
    opts: THREE.MeshPhysicalMaterialParameters,
    darkenFactor = 0.34
  ): THREE.MeshPhysicalMaterial {
    const mat = new THREE.MeshPhysicalMaterial({
      envMapIntensity: 0.52,
      ...opts,
    });
    mat.userData.frontColor = mat.color.clone();
    this.materials.push(mat);

    const backMat = mat.clone();
    backMat.color.copy(mat.color).multiplyScalar(darkenFactor);
    backMat.roughness = Math.min(1, (mat.roughness ?? 0.4) + 0.4);
    backMat.metalness = (mat.metalness ?? 0) * 0.2;
    backMat.clearcoat = 0;
    backMat.envMapIntensity = 0.1;
    if (mat.transparent) {
      backMat.opacity = Math.min(0.92, (mat.opacity ?? 1) * 1.18);
    }
    this.materials.push(backMat);
    this.backMaterialMap.set(mat, backMat);
    return mat;
  }

  private addMesh(
    group: THREE.Group,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    pos: [number, number, number] = [0, 0, 0],
    rot: [number, number, number] = [0, 0, 0],
    scale: [number, number, number] = [1, 1, 1]
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    mesh.scale.set(scale[0], scale[1], scale[2]);
    mesh.castShadow = !this.isSoftwareGl;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  private addContactShadow(group: THREE.Group, scaleX = 1, scaleZ = 1): void {
    const shadow = new THREE.Mesh(this.sharedShadowGeo, this.sharedShadowMat);
    shadow.position.set(0, 0.012, 0);
    shadow.scale.set(scaleX, 1, scaleZ);
    shadow.userData.isShadow = true;
    group.add(shadow);
  }

  // Deep, vivid solid tile palette matching the crisp Ular Tangga Ceria UI buttons!
  private static readonly BOARD_TILE_COLORS = [
    0x0e8fd1, // Deep Cerulean Blue
    0xf2bd00, // Rich Sunny Yellow
    0x279c30, // Deep Fresh Grass Green
    0xe87308, // Rich Tangerine Orange
    0xc91a73, // Deep Berry Magenta
    0x652998, // Deep Royal Purple
    0xd11e1e, // Deep Tomato Red
  ];

  public createShelfUnit(rows: number, colIdx = 0): THREE.Group {
    const unit = new THREE.Group();
    const totalW = COMPARTMENT_WIDTH + BOARD_THICKNESS * 2;
    const totalH = rows * COMPARTMENT_HEIGHT + (rows + 1) * BOARD_THICKNESS;

    const frontWoodMat = new THREE.MeshPhysicalMaterial({
      map: this.textures.wood.map,
      bumpMap: this.textures.wood.bumpMap,
      bumpScale: 0.036,
      roughnessMap: this.textures.wood.roughnessMap,
      roughness: 0.58,
      metalness: 0.02,
      clearcoat: 0.14,
      clearcoatRoughness: 0.48,
      envMapIntensity: 0.14,
    });
    const trimWoodMat = new THREE.MeshPhysicalMaterial({
      color: 0x7c3a12, // Rich warm walnut-honey border matching Ular Tangga frame
      roughness: 0.48,
      metalness: 0.03,
      clearcoat: 0.2,
      clearcoatRoughness: 0.38,
      envMapIntensity: 0.18,
    });
    this.materials.push(frontWoodMat, trimWoodMat);

    // Side walls
    const sideGeo = this.trackGeo(new THREE.BoxGeometry(BOARD_THICKNESS, totalH, COMPARTMENT_DEPTH));
    const leftSide = new THREE.Mesh(sideGeo, frontWoodMat);
    leftSide.position.set(-(COMPARTMENT_WIDTH + BOARD_THICKNESS) / 2, totalH / 2, 0);
    leftSide.castShadow = !this.isSoftwareGl;
    leftSide.receiveShadow = true;
    unit.add(leftSide);

    const rightSide = new THREE.Mesh(sideGeo, frontWoodMat);
    rightSide.position.set((COMPARTMENT_WIDTH + BOARD_THICKNESS) / 2, totalH / 2, 0);
    rightSide.castShadow = !this.isSoftwareGl;
    rightSide.receiveShadow = true;
    unit.add(rightSide);

    // Rich, saturated Ular Tangga colored tile back panel for EVERY individual compartment!
    const tileBackGeo = this.trackGeo(
      new THREE.BoxGeometry(COMPARTMENT_WIDTH + 0.02, COMPARTMENT_HEIGHT + 0.02, 0.1)
    );
    for (let r = 0; r < rows; r++) {
      const colorIdx = (colIdx * 3 + r * 2 + (colIdx % 2)) % KitchenModelFactory.BOARD_TILE_COLORS.length;
      const tileColor = KitchenModelFactory.BOARD_TILE_COLORS[colorIdx];
      const tileMat = new THREE.MeshStandardMaterial({
        color: tileColor,
        emissive: tileColor,
        emissiveIntensity: 0.22,
        roughness: 0.88,
        metalness: 0.0,
        envMapIntensity: 0.0,
      });
      this.materials.push(tileMat);
      const tile = new THREE.Mesh(tileBackGeo, tileMat);
      const tileY = BOARD_THICKNESS + r * (COMPARTMENT_HEIGHT + BOARD_THICKNESS) + COMPARTMENT_HEIGHT / 2;
      tile.position.set(0, tileY, -COMPARTMENT_DEPTH / 2 + 0.05);
      tile.receiveShadow = true;
      unit.add(tile);
    }

    // Shelf planks + front crisp wooden trim
    const shelfGeo = this.trackGeo(new THREE.BoxGeometry(totalW, BOARD_THICKNESS, COMPARTMENT_DEPTH));
    const trimGeo = this.trackGeo(new THREE.BoxGeometry(totalW + 0.02, 0.05, 0.048));

    for (let r = 0; r <= rows; r++) {
      const y = BOARD_THICKNESS / 2 + r * (COMPARTMENT_HEIGHT + BOARD_THICKNESS);
      const plank = new THREE.Mesh(shelfGeo, frontWoodMat);
      plank.position.set(0, y, 0);
      plank.castShadow = !this.isSoftwareGl;
      plank.receiveShadow = true;
      unit.add(plank);

      const trim = new THREE.Mesh(trimGeo, trimWoodMat);
      trim.position.set(0, y + BOARD_THICKNESS / 2 - 0.025, COMPARTMENT_DEPTH / 2 + 0.006);
      unit.add(trim);
    }

    // Warm sturdy cabinet crown molding
    const crownGeo = this.trackGeo(new THREE.BoxGeometry(totalW + 0.14, 0.09, COMPARTMENT_DEPTH + 0.1));
    const crown = new THREE.Mesh(crownGeo, trimWoodMat);
    crown.position.set(0, totalH + 0.045, 0.02);
    crown.castShadow = !this.isSoftwareGl;
    unit.add(crown);

    const lipGeo = this.trackGeo(new THREE.BoxGeometry(totalW + 0.2, 0.036, COMPARTMENT_DEPTH + 0.14));
    const lip = new THREE.Mesh(lipGeo, frontWoodMat);
    lip.position.set(0, totalH + 0.105, 0.03);
    unit.add(lip);

    return unit;
  }

  public createItemMesh(type: KitchenItemType): THREE.Group {
    const g = new THREE.Group();
    g.userData.itemType = type;

    switch (type) {
      case 'ketchup': {
        const bodyPts = [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.24, 0),
          new THREE.Vector2(0.285, 0.09),
          new THREE.Vector2(0.285, 0.68),
          new THREE.Vector2(0.23, 0.89),
          new THREE.Vector2(0.115, 1.03),
          new THREE.Vector2(0.115, 1.13),
          new THREE.Vector2(0, 1.13),
        ];
        const bodyMat = this.makePhysicalMat({
          color: 0xe61c17,
          roughness: 0.16,
          metalness: 0.06,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
        });
        const capMat = this.makePhysicalMat({
          color: 0xffffff,
          roughness: 0.28,
          metalness: 0.04,
          clearcoat: 0.6,
          clearcoatRoughness: 0.18,
        });
        const collarMat = this.makePhysicalMat({
          color: 0xffd000,
          roughness: 0.26,
          metalness: 0.25,
          clearcoat: 0.8,
        });
        const tipMat = this.makePhysicalMat({
          color: 0xb91c1c,
          roughness: 0.22,
          clearcoat: 0.9,
        });
        const labelMat = this.makePhysicalMat({
          map: this.textures.labels.ketchup,
          roughness: 0.38,
          metalness: 0,
          clearcoat: 0.35,
          clearcoatRoughness: 0.3,
        });
        this.addMesh(g, this.trackGeo(new THREE.LatheGeometry(bodyPts, 28)), bodyMat);
        // White ribbed cap + nozzle
        this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.132, 0.145, 0.18, 22)), capMat, [0, 1.2, 0]);
        this.addMesh(g, this.trackGeo(new THREE.TorusGeometry(0.138, 0.016, 8, 22)), collarMat, [0, 1.09, 0], [Math.PI / 2, 0, 0]);
        this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.055, 0.095, 0.08, 18)), tipMat, [0, 1.32, 0]);
        this.addMesh(
          g,
          this.trackGeo(new THREE.CylinderGeometry(0.291, 0.291, 0.46, 28, 1, true, -Math.PI * 0.44, Math.PI * 0.88)),
          labelMat,
          [0, 0.44, 0]
        );
        this.addContactShadow(g, 0.94, 0.94);
        break;
      }

      case 'milk': {
        const bodyPts = [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.265, 0),
          new THREE.Vector2(0.305, 0.13),
          new THREE.Vector2(0.305, 0.62),
          new THREE.Vector2(0.225, 0.88),
          new THREE.Vector2(0.13, 1.01),
          new THREE.Vector2(0.13, 1.12),
          new THREE.Vector2(0, 1.12),
        ];
        const bodyMat = this.makePhysicalMat({
          color: 0xffffff,
          roughness: 0.14,
          metalness: 0.02,
          clearcoat: 1.0,
          clearcoatRoughness: 0.06,
        });
        const capMat = this.makePhysicalMat({
          color: 0x1d4ed8,
          roughness: 0.24,
          metalness: 0.14,
          clearcoat: 0.85,
          clearcoatRoughness: 0.12,
        });
        const bandMat = this.makePhysicalMat({
          map: this.textures.labels.milk,
          roughness: 0.36,
          metalness: 0,
          clearcoat: 0.35,
        });
        const ringMat = this.makePhysicalMat({
          color: 0x38bdf8,
          roughness: 0.22,
          metalness: 0.2,
          clearcoat: 0.9,
        });
        this.addMesh(g, this.trackGeo(new THREE.LatheGeometry(bodyPts, 28)), bodyMat);
        this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.155, 0.155, 0.16, 22)), capMat, [0, 1.16, 0]);
        this.addMesh(g, this.trackGeo(new THREE.TorusGeometry(0.135, 0.022, 10, 22)), ringMat, [0, 1.04, 0], [Math.PI / 2, 0, 0]);
        this.addMesh(g, this.trackGeo(new THREE.TorusGeometry(0.15, 0.015, 8, 22)), ringMat, [0, 1.23, 0], [Math.PI / 2, 0, 0]);
        this.addMesh(
          g,
          this.trackGeo(new THREE.CylinderGeometry(0.311, 0.311, 0.39, 28, 1, true, -Math.PI * 0.46, Math.PI * 0.92)),
          bandMat,
          [0, 0.4, 0]
        );
        this.addContactShadow(g, 0.98, 0.98);
        break;
      }

      case 'olive_oil': {
        const bodyPts = [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.22, 0),
          new THREE.Vector2(0.325, 0.22),
          new THREE.Vector2(0.305, 0.54),
          new THREE.Vector2(0.145, 0.8),
          new THREE.Vector2(0.095, 1.06),
          new THREE.Vector2(0.125, 1.15),
          new THREE.Vector2(0, 1.15),
        ];
        // Rich glowing golden-green oil inner core visible through glossy glass!
        const oilCoreMat = this.makePhysicalMat({
          color: 0xd9f932,
          emissive: 0x3f6212,
          emissiveIntensity: 0.28,
          roughness: 0.12,
          metalness: 0.04,
        });
        const glassMat = this.makePhysicalMat({
          color: 0x65d61a,
          roughness: 0.06,
          metalness: 0.1,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          transparent: true,
          opacity: 0.66,
          depthWrite: false,
        });
        const corkMat = this.makePhysicalMat({ color: 0xc2894a, roughness: 0.92, metalness: 0 });
        const neckRingMat = this.makePhysicalMat({ color: 0xfacc15, roughness: 0.32, metalness: 0.35, clearcoat: 0.6 });
        const labelMat = this.makePhysicalMat({
          map: this.textures.labels.olive_oil,
          roughness: 0.44,
          metalness: 0,
          clearcoat: 0.25,
        });

        // Inner oil fill
        this.addMesh(g, this.trackGeo(new THREE.LatheGeometry(bodyPts, 24)), oilCoreMat, [0, 0.02, 0], [0, 0, 0], [0.88, 0.64, 0.88]);
        // Outer crystal emerald glass bottle
        const glass = this.addMesh(g, this.trackGeo(new THREE.LatheGeometry(bodyPts, 28)), glassMat);
        glass.renderOrder = 2;

        // Tapered cork + golden foil band + curved handle
        this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.105, 0.082, 0.2, 18)), corkMat, [0, 1.2, 0]);
        this.addMesh(g, this.trackGeo(new THREE.TorusGeometry(0.116, 0.026, 10, 22)), neckRingMat, [0, 0.95, 0], [Math.PI / 2, 0, 0]);

        const handleCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.11, 0.94, 0),
          new THREE.Vector3(0.35, 0.87, 0),
          new THREE.Vector3(0.36, 0.63, 0),
          new THREE.Vector3(0.25, 0.55, 0),
        ]);
        this.addMesh(
          g,
          this.trackGeo(new THREE.TubeGeometry(handleCurve, 16, 0.036, 10, false)),
          this.makePhysicalMat({ color: 0x84e116, roughness: 0.1, clearcoat: 1.0 })
        );
        // Wrap-around label
        const lbl = this.addMesh(
          g,
          this.trackGeo(new THREE.CylinderGeometry(0.33, 0.33, 0.33, 28, 1, true, -Math.PI * 0.44, Math.PI * 0.88)),
          labelMat,
          [0, 0.36, 0]
        );
        lbl.renderOrder = 3;
        this.addContactShadow(g, 0.98, 0.96);
        break;
      }

      case 'sugar_jar': {
        const bodyPts = [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.26, 0),
          new THREE.Vector2(0.35, 0.16),
          new THREE.Vector2(0.35, 0.63),
          new THREE.Vector2(0.25, 0.8),
          new THREE.Vector2(0.24, 0.87),
          new THREE.Vector2(0, 0.87),
        ];
        const jarMat = this.makePhysicalMat({
          color: 0xff6e0a,
          roughness: 0.16,
          metalness: 0.05,
          clearcoat: 1.0,
          clearcoatRoughness: 0.07,
        });
        const lidMat = this.makePhysicalMat({
          color: 0xfff8eb,
          roughness: 0.24,
          metalness: 0.04,
          clearcoat: 0.8,
        });
        const goldRimMat = this.makePhysicalMat({
          color: 0xfbbf24,
          roughness: 0.22,
          metalness: 0.82,
        });
        const labelMat = this.makePhysicalMat({
          map: this.textures.labels.sugar_jar,
          roughness: 0.4,
          metalness: 0,
          clearcoat: 0.3,
        });
        this.addMesh(g, this.trackGeo(new THREE.LatheGeometry(bodyPts, 28)), jarMat);
        this.addMesh(g, this.trackGeo(new THREE.TorusGeometry(0.255, 0.022, 10, 24)), goldRimMat, [0, 0.82, 0], [Math.PI / 2, 0, 0]);
        this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.295, 0.3, 0.14, 24)), lidMat, [0, 0.9, 0]);
        this.addMesh(g, this.trackGeo(new THREE.SphereGeometry(0.105, 18, 14)), lidMat, [0, 1.03, 0]);
        this.addMesh(
          g,
          this.trackGeo(new THREE.CylinderGeometry(0.356, 0.356, 0.4, 28, 1, true, -Math.PI * 0.44, Math.PI * 0.88)),
          labelMat,
          [0, 0.4, 0]
        );
        this.addContactShadow(g, 1.06, 1.06);
        break;
      }

      case 'coffee_bag': {
        const bagMat = this.makePhysicalMat({
          color: 0xf5a623,
          roughness: 0.68,
          metalness: 0.02,
          sheen: 0.45,
          sheenColor: new THREE.Color(0xffe0a3),
        });
        const foldMat = this.makePhysicalMat({ color: 0xd97706, roughness: 0.72, metalness: 0.02 });
        const clipMat = this.makePhysicalMat({ color: 0x3f1e0e, roughness: 0.28, metalness: 0.25, clearcoat: 0.6 });
        const labelMat = this.makePhysicalMat({
          map: this.textures.labels.coffee_bag,
          roughness: 0.55,
          metalness: 0,
          clearcoat: 0.25,
        });

        const shape = new THREE.Shape();
        shape.moveTo(-0.28, 0);
        shape.lineTo(0.28, 0);
        shape.lineTo(0.31, 0.79);
        shape.lineTo(-0.31, 0.79);
        shape.closePath();
        const bagGeo = this.trackGeo(
          new THREE.ExtrudeGeometry(shape, {
            depth: 0.36,
            bevelEnabled: true,
            bevelThickness: 0.045,
            bevelSize: 0.032,
            bevelSegments: 3,
          })
        );
        bagGeo.translate(0, 0.03, -0.18);
        this.addMesh(g, bagGeo, bagMat);
        // Folded kraft cuff + embossed wave edge
        this.addMesh(g, this.trackGeo(new THREE.BoxGeometry(0.66, 0.19, 0.24)), foldMat, [0, 0.89, 0], [0.16, 0, 0]);
        this.addMesh(g, this.trackGeo(new THREE.BoxGeometry(0.45, 0.09, 0.1)), clipMat, [0, 0.97, 0.1]);
        this.addMesh(g, this.trackGeo(new THREE.PlaneGeometry(0.52, 0.36)), labelMat, [0, 0.43, 0.228]);
        this.addContactShadow(g, 1.0, 0.88);
        break;
      }

      case 'soy_sauce': {
        const bodyPts = [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.215, 0),
          new THREE.Vector2(0.255, 0.13),
          new THREE.Vector2(0.255, 0.69),
          new THREE.Vector2(0.185, 0.89),
          new THREE.Vector2(0.095, 1.09),
          new THREE.Vector2(0.105, 1.2),
          new THREE.Vector2(0, 1.2),
        ];
        const bottleMat = this.makePhysicalMat({
          color: 0x3b150c,
          roughness: 0.1,
          metalness: 0.1,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
        });
        const capMat = this.makePhysicalMat({
          color: 0xffd60a,
          roughness: 0.22,
          metalness: 0.14,
          clearcoat: 0.9,
        });
        const neckMat = this.makePhysicalMat({
          color: 0xe61c17,
          roughness: 0.24,
          clearcoat: 0.85,
        });
        const labelMat = this.makePhysicalMat({
          map: this.textures.labels.soy_sauce,
          roughness: 0.36,
          metalness: 0,
          clearcoat: 0.4,
        });
        this.addMesh(g, this.trackGeo(new THREE.LatheGeometry(bodyPts, 28)), bottleMat);
        this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.112, 0.118, 0.14, 20)), capMat, [0, 1.26, 0]);
        this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.115, 0.148, 0.12, 20)), neckMat, [0, 1.07, 0]);
        this.addMesh(
          g,
          this.trackGeo(new THREE.CylinderGeometry(0.261, 0.261, 0.48, 28, 1, true, -Math.PI * 0.45, Math.PI * 0.9)),
          labelMat,
          [0, 0.43, 0]
        );
        this.addContactShadow(g, 0.9, 0.9);
        break;
      }

      case 'teapot': {
        const bodyMat = this.makePhysicalMat({
          color: 0x00a2ff,
          roughness: 0.12,
          metalness: 0.12,
          clearcoat: 1.0,
          clearcoatRoughness: 0.06,
        });
        const rimMat = this.makePhysicalMat({
          color: 0xfff8dc,
          roughness: 0.22,
          metalness: 0.08,
          clearcoat: 0.85,
        });
        const goldMat = this.makePhysicalMat({
          color: 0xfbbf24,
          roughness: 0.16,
          metalness: 0.92,
        });
        // Plump ceramic kettle + gold belly stripe
        this.addMesh(g, this.trackGeo(new THREE.SphereGeometry(0.33, 28, 20)), bodyMat, [0, 0.33, 0], [0, 0, 0], [1, 0.86, 1]);
        this.addMesh(g, this.trackGeo(new THREE.TorusGeometry(0.326, 0.018, 8, 28)), goldMat, [0, 0.33, 0], [Math.PI / 2, 0, 0]);
        this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.22, 0.27, 0.09, 22)), bodyMat, [0, 0.045, 0]);
        this.addMesh(g, this.trackGeo(new THREE.TorusGeometry(0.19, 0.032, 10, 24)), rimMat, [0, 0.58, 0], [Math.PI / 2, 0, 0]);
        this.addMesh(g, this.trackGeo(new THREE.SphereGeometry(0.18, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)), bodyMat, [0, 0.58, 0]);
        this.addMesh(g, this.trackGeo(new THREE.SphereGeometry(0.072, 16, 12)), goldMat, [0, 0.79, 0]);
        // Sculpted pouring spout
        const spoutCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.24, 0.26, 0),
          new THREE.Vector3(-0.4, 0.39, 0),
          new THREE.Vector3(-0.46, 0.58, 0),
        ]);
        this.addMesh(g, this.trackGeo(new THREE.TubeGeometry(spoutCurve, 16, 0.056, 12, false)), bodyMat);
        // Handle
        const handleCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.26, 0.49, 0),
          new THREE.Vector3(0.47, 0.45, 0),
          new THREE.Vector3(0.45, 0.22, 0),
          new THREE.Vector3(0.25, 0.19, 0),
        ]);
        this.addMesh(g, this.trackGeo(new THREE.TubeGeometry(handleCurve, 16, 0.04, 12, false)), rimMat);
        this.addContactShadow(g, 1.08, 0.94);
        break;
      }

      case 'rice_bowl': {
        const bowlPts = [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.18, 0),
          new THREE.Vector2(0.21, 0.07),
          new THREE.Vector2(0.33, 0.27),
          new THREE.Vector2(0.37, 0.45),
          new THREE.Vector2(0.335, 0.46),
          new THREE.Vector2(0.285, 0.36),
          new THREE.Vector2(0, 0.32),
        ];
        const bowlMat = this.makePhysicalMat({
          color: 0xff2957,
          roughness: 0.14,
          metalness: 0.08,
          clearcoat: 1.0,
          clearcoatRoughness: 0.06,
        });
        const goldRimMat = this.makePhysicalMat({ color: 0xfacc15, roughness: 0.2, metalness: 0.85 });
        const riceMat = this.makePhysicalMat({
          color: 0xffffff,
          bumpMap: this.textures.riceBump,
          bumpScale: 0.045,
          roughness: 0.72,
          metalness: 0,
        });
        const plumMat = this.makePhysicalMat({ color: 0xe11d48, roughness: 0.32, clearcoat: 0.7 });
        const stickMat = this.makePhysicalMat({ color: 0xd99b52, roughness: 0.48, clearcoat: 0.35 });
        const stickTipMat = this.makePhysicalMat({ color: 0xef4444, roughness: 0.32, clearcoat: 0.7 });

        this.addMesh(g, this.trackGeo(new THREE.LatheGeometry(bowlPts, 28)), bowlMat);
        this.addMesh(g, this.trackGeo(new THREE.TorusGeometry(0.355, 0.02, 10, 28)), goldRimMat, [0, 0.45, 0], [Math.PI / 2, 0, 0]);
        this.addMesh(g, this.trackGeo(new THREE.SphereGeometry(0.31, 24, 16)), riceMat, [0, 0.43, 0], [0, 0, 0], [1, 0.74, 1]);
        this.addMesh(g, this.trackGeo(new THREE.SphereGeometry(0.08, 14, 10)), plumMat, [0, 0.65, 0.04]);
        // Varnished chopsticks with red tips
        this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.015, 0.023, 0.88, 10)), stickMat, [0.02, 0.57, 0.16], [0.12, 0.1, Math.PI / 2 - 0.18]);
        this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.015, 0.023, 0.88, 10)), stickMat, [0.04, 0.6, 0.08], [0.12, 0.04, Math.PI / 2 - 0.22]);
        this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.017, 0.019, 0.16, 10)), stickTipMat, [0.39, 0.64, 0.18], [0.12, 0.1, Math.PI / 2 - 0.18]);
        this.addContactShadow(g, 0.98, 0.98);
        break;
      }

      case 'honey_jar': {
        const honeyCoreMat = this.makePhysicalMat({
          color: 0xffb300,
          emissive: 0x92400e,
          emissiveIntensity: 0.24,
          roughness: 0.1,
          metalness: 0.06,
        });
        const jarGlassMat = this.makePhysicalMat({
          color: 0xffcc29,
          roughness: 0.06,
          metalness: 0.08,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        });
        const clothMat = this.makePhysicalMat({
          map: this.textures.gingham,
          roughness: 0.82,
          metalness: 0,
          sheen: 0.5,
        });
        const ribbonMat = this.makePhysicalMat({ color: 0xfef3c7, roughness: 0.62, metalness: 0 });
        const dipperMat = this.makePhysicalMat({ color: 0xb46927, roughness: 0.52, clearcoat: 0.35 });
        const labelMat = this.makePhysicalMat({
          map: this.textures.labels.honey_jar,
          roughness: 0.42,
          clearcoat: 0.3,
        });

        // Glowing golden honey inside hexagonal crystal jar
        this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.28, 0.26, 0.56, 8)), honeyCoreMat, [0, 0.3, 0]);
        const glass = this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.33, 0.31, 0.69, 8)), jarGlassMat, [0, 0.345, 0]);
        glass.renderOrder = 2;
        // Gingham red/white cloth bonnet lid
        this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.25, 0.295, 0.16, 20)), clothMat, [0, 0.75, 0]);
        this.addMesh(g, this.trackGeo(new THREE.TorusGeometry(0.258, 0.032, 10, 20)), ribbonMat, [0, 0.69, 0], [Math.PI / 2, 0, 0]);
        // Grooved honey dipper
        this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.46, 10)), dipperMat, [0.15, 0.96, 0], [0, 0, -0.34]);
        this.addMesh(g, this.trackGeo(new THREE.SphereGeometry(0.062, 14, 12)), dipperMat, [0.22, 1.15, 0]);
        const lbl = this.addMesh(g, this.trackGeo(new THREE.PlaneGeometry(0.45, 0.3)), labelMat, [0, 0.35, 0.316]);
        lbl.renderOrder = 3;
        this.addContactShadow(g, 1.02, 1.02);
        break;
      }

      case 'salt_shaker': {
        const glassMat = this.makePhysicalMat({
          color: 0xbde8ff,
          roughness: 0.05,
          metalness: 0.1,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          transparent: true,
          opacity: 0.52,
          depthWrite: false,
        });
        const saltMat = this.makePhysicalMat({ color: 0xffffff, roughness: 0.85, metalness: 0 });
        const capMat = this.makePhysicalMat({
          color: 0xe2e8f0,
          roughness: 0.14,
          metalness: 0.94,
        });
        const capTopMat = this.makePhysicalMat({
          map: this.textures.saltCap,
          roughness: 0.22,
          metalness: 0.85,
        });
        const labelMat = this.makePhysicalMat({
          map: this.textures.labels.salt_shaker,
          roughness: 0.38,
          clearcoat: 0.35,
        });
        // Sparkling white salt core inside
        this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.2, 0.23, 0.52, 8)), saltMat, [0, 0.29, 0]);
        const glass = this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.25, 0.28, 0.74, 8)), glassMat, [0, 0.37, 0]);
        glass.renderOrder = 2;
        // Gleaming brushed chrome dome cap with perforated holes texture
        this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.215, 0.25, 0.13, 24)), capMat, [0, 0.79, 0]);
        this.addMesh(g, this.trackGeo(new THREE.SphereGeometry(0.215, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)), capTopMat, [0, 0.84, 0]);
        const lbl = this.addMesh(g, this.trackGeo(new THREE.PlaneGeometry(0.38, 0.24)), labelMat, [0, 0.38, 0.268]);
        lbl.renderOrder = 3;
        this.addContactShadow(g, 0.92, 0.92);
        break;
      }

      case 'mug': {
        const bodyMat = this.makePhysicalMat({
          color: 0x05b578,
          roughness: 0.14,
          metalness: 0.06,
          clearcoat: 1.0,
          clearcoatRoughness: 0.07,
        });
        const rimMat = this.makePhysicalMat({
          color: 0xfffaf0,
          roughness: 0.2,
          metalness: 0.04,
          clearcoat: 0.85,
        });
        const coffeeMat = this.makePhysicalMat({
          map: this.textures.latteArt,
          roughness: 0.16,
          clearcoat: 0.7,
        });
        const stripeMat = this.makePhysicalMat({
          color: 0xfacc15,
          roughness: 0.26,
          metalness: 0.35,
          clearcoat: 0.8,
        });
        this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.28, 0.245, 0.74, 28)), bodyMat, [0, 0.37, 0]);
        this.addMesh(g, this.trackGeo(new THREE.TorusGeometry(0.27, 0.028, 10, 28)), rimMat, [0, 0.74, 0], [Math.PI / 2, 0, 0]);
        this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.252, 0.252, 0.04, 24)), coffeeMat, [0, 0.71, 0]);
        this.addMesh(g, this.trackGeo(new THREE.CylinderGeometry(0.274, 0.264, 0.12, 28, 1, true)), stripeMat, [0, 0.36, 0]);
        const handleCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.25, 0.58, 0),
          new THREE.Vector3(0.46, 0.53, 0),
          new THREE.Vector3(0.44, 0.22, 0),
          new THREE.Vector3(0.23, 0.18, 0),
        ]);
        this.addMesh(g, this.trackGeo(new THREE.TubeGeometry(handleCurve, 16, 0.044, 12, false)), rimMat);
        this.addContactShadow(g, 0.98, 0.98);
        break;
      }

      case 'frying_pan': {
        const ironMat = this.makePhysicalMat({
          color: 0x262c34,
          roughness: 0.44,
          metalness: 0.82,
        });
        const rivetMat = this.makePhysicalMat({
          color: 0xe2e8f0,
          roughness: 0.2,
          metalness: 0.95,
        });
        const handleMat = this.makePhysicalMat({
          color: 0xef233c,
          roughness: 0.22,
          metalness: 0.08,
          clearcoat: 0.95,
        });
        const eggWhiteMat = this.makePhysicalMat({
          color: 0xffffff,
          roughness: 0.22,
          clearcoat: 0.65,
        });
        const eggEdgeMat = this.makePhysicalMat({
          color: 0xd99b52,
          roughness: 0.55,
        });
        const yolkMat = this.makePhysicalMat({
          color: 0xffb703,
          roughness: 0.08,
          metalness: 0.04,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
        });

        const panSub = new THREE.Group();
        panSub.position.set(0, 0.42, 0.03);
        panSub.rotation.set(Math.PI * 0.42, 0, 0.16);

        this.addMesh(panSub, this.trackGeo(new THREE.CylinderGeometry(0.37, 0.33, 0.14, 28)), ironMat);
        this.addMesh(panSub, this.trackGeo(new THREE.TorusGeometry(0.36, 0.034, 12, 28)), ironMat, [0, 0.065, 0], [Math.PI / 2, 0, 0]);
        // Crispy browned egg rim + glossy white + vivid orange-gold yolk
        this.addMesh(panSub, this.trackGeo(new THREE.CylinderGeometry(0.245, 0.255, 0.025, 22)), eggEdgeMat, [0, 0.064, 0.02]);
        this.addMesh(panSub, this.trackGeo(new THREE.CylinderGeometry(0.225, 0.238, 0.036, 22)), eggWhiteMat, [0, 0.072, 0.02]);
        this.addMesh(panSub, this.trackGeo(new THREE.SphereGeometry(0.118, 20, 14)), yolkMat, [0.02, 0.088, 0.01], [0, 0, 0], [1, 0.64, 1]);
        // Brushed steel rivet collar + cherry-red silicone handle
        this.addMesh(panSub, this.trackGeo(new THREE.BoxGeometry(0.12, 0.06, 0.12)), rivetMat, [0, 0.03, -0.35]);
        this.addMesh(panSub, this.trackGeo(new THREE.CylinderGeometry(0.048, 0.058, 0.5, 16)), handleMat, [0, 0.03, -0.58], [Math.PI / 2, 0, 0]);

        g.add(panSub);
        this.addContactShadow(g, 1.02, 0.76);
        break;
      }
    }

    return g;
  }

  public setItemLayerVisual(group: THREE.Group, isBackLayer: boolean): void {
    group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (mesh.userData.isShadow) {
          mesh.visible = !isBackLayer;
          return;
        }
        const curMat = mesh.material as THREE.Material;
        if (!mesh.userData.frontMat) {
          mesh.userData.frontMat = curMat;
          mesh.userData.backMat = this.backMaterialMap.get(curMat) ?? curMat;
        }
        mesh.material = isBackLayer ? mesh.userData.backMat : mesh.userData.frontMat;
        mesh.castShadow = !this.isSoftwareGl && !isBackLayer;
      }
    });
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.geometries = [];
    this.materials = [];
    this.backMaterialMap.clear();
  }
}
