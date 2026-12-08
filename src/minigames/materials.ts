// The first six numeric IDs are also used by boards from the original forge.
export const materials = [
  { id: 0, name: '炭块', icon: 'coal' },
  { id: 1, name: '生铁锭', icon: 'iron' },
  { id: 2, name: '精钢条', icon: 'steel' },
  { id: 3, name: '赤铜块', icon: 'copper' },
  { id: 4, name: '雷晶石', icon: 'crystal' },
  { id: 5, name: '金沙囊', icon: 'gold' },
  { id: 6, name: '紫萤石', icon: 'fluorite' },
  { id: 7, name: '赤焰鳞', icon: 'firescale' },
  { id: 8, name: '月白珠', icon: 'pearl' },
  { id: 9, name: '沉香木', icon: 'agarwood' },
  { id: 10, name: '青羽翎', icon: 'feather' },
  { id: 11, name: '陨铁环', icon: 'meteor-ring' },
] as const
export type Material = typeof materials[number]['id']
