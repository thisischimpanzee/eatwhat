import type { Budget, Coordinates, Restaurant } from './restaurants';

const menus: { budget: Budget; category: string; names: string[] }[] = [
  { budget: '0-30', category: '快餐小吃', names: ['阿禾牛肉面', '巷口小馄饨', '米粒便当铺', '小满螺蛳粉', '早晚饺子馆', '胡同煎饼屋', '暖暖粥铺', '街角炸鸡社'] },
  { budget: '30-50', category: '咖啡轻食', names: ['午间绿叶轻食', '松果咖啡厨房', '谷物三明治', '半日沙拉所', '橙子饭团屋', '小岛咖喱饭', '麦田披萨角', '晴天贝果店'] },
  { budget: '50-100', category: '中餐料理', names: ['好好吃饭小馆', '山间日式食堂', '青禾家常菜', '满桌韩式料理', '红瓦小火锅', '竹里川菜馆', '南风粤菜馆', '炭火烧肉屋'] },
  { budget: '100+', category: '特色餐厅', names: ['星光牛排馆', '白帆海鲜餐厅', '玫瑰法式厨房', '月台特色餐厅', '金桂私房菜', '云端西餐厅', '庭院炭烤餐厅', '湖畔鲜鱼宴'] },
];
export function mockRestaurants(origin: Coordinates): Restaurant[] {
  // Synthetic prices for tests and explicitly labelled keyless demo mode only.
  return menus.flatMap((menu, group) => menu.names.map((name, index) => {
    const distance = [180, 290, 420, 620, 780, 950, 1350, 1800][index] + group * 12;
    const angle = (index + group * 2) * .8;
    return {
      id: `lunch-${group}-${index}`, name, category: menu.category, cost: [20, 40, 75, 150][group], distance, openingHours: '24小时营业',
      address: `午光街${12 + group * 20 + index * 3}号 · ${index % 2 ? '街角小院' : '一层沿街'}`,
      location: { lng: origin.lng + Math.cos(angle)*distance/(111320*Math.cos(origin.lat*Math.PI/180)), lat: origin.lat + Math.sin(angle)*distance/111320 },
    };
  }));
}
