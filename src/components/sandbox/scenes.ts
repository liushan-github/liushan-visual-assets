import { sceneReadings } from '../../lib/skills/panelData';
import { Building2, Cpu, Landmark, Satellite, ShieldCheck, Zap, type LucideIcon } from 'lucide-react';
import city from '../../assets/resource-previews/smart-city.jpg';
import energy from '../../assets/resource-previews/smart-energy.jpg';
import park from '../../assets/resource-previews/smart-park.jpg';

export interface ScenePoint {
  name: string;
  x: number;
  y: number;
  label: string;
  value: string;
}

export interface Scene {
  name: string;
  icon: LucideIcon;
  accent: string;
  image?: string;
  alt: string;
  ratio: number;
  points: ScenePoint[];
  area: number[];
  waveform: number[];
  stats: [label: string, value: string, trend: string][];
  bars: [string, number][];
}

// Anchor positions are percentages of the original artwork, before the viewport crop.
export const scenes: Record<string, Scene> = {
  'smart-city': {
    name: '智慧城市', icon: Building2, accent: '#59c7ff', image: city, ratio: 16 / 9,
    alt: '沿江街区、道路和楼宇的城市数字孪生模型',
    points: [
      { name: '感知网关', x: 36.6, y: 49, label: '接入终端', value: '3,216 台' },
      { name: '滨江新区', x: 52.5, y: 34, label: '感知覆盖', value: '96%' },
      { name: '交通枢纽', x: 61.7, y: 63, label: '小时车流', value: '6,814 辆' },
    ],
    ...sceneReadings['smart-city'],
  },
  'smart-energy': {
    name: '智慧能源', icon: Zap, accent: '#43e5ad', image: energy, ratio: 16 / 9,
    alt: '发电装置、厂房与配电设施的能源工厂模型',
    points: [
      { name: '供配电', x: 34, y: 36, label: '电压', value: '500 kV' },
      { name: '主厂房', x: 43, y: 66, label: '当前负荷', value: '762 MW' },
      { name: '储能系统', x: 67, y: 52, label: '剩余电量', value: '842 MWh' },
    ],
    ...sceneReadings['smart-energy'],
  },
  'aerospace-ops': {
    name: '航天测控', icon: Satellite, accent: '#ffc76a', ratio: 640 / 320,
    alt: '地球周围的低轨卫星与过境轨道',
    points: [
      { name: 'LEO-09', x: 25, y: 49, label: '过境仰角', value: '42.6°' },
      { name: 'LEO-12', x: 58, y: 32, label: '星下点速度', value: '7.1 km/s' },
      { name: 'LEO-16', x: 72, y: 69, label: '窗口剩余', value: '04:26' },
    ],
    ...sceneReadings['aerospace-ops'],
  },
  'ai-compute': {
    name: '智算集群', icon: Cpu, accent: '#bb9bff', ratio: 640 / 320,
    alt: '计算核心与多组加速节点的立体互联拓扑',
    points: [
      { name: 'Pod 01', x: 26.2, y: 49, label: '显存利用率', value: '97%' },
      { name: '核心交换', x: 50, y: 29, label: '上行带宽', value: '400 Gbps' },
      { name: 'Pod 08', x: 73.8, y: 55, label: '显存利用率', value: '84%' },
    ],
    ...sceneReadings['ai-compute'],
  },
  'cyber-sec': {
    name: '网络安全', icon: ShieldCheck, accent: '#ff889e', ratio: 640 / 320,
    alt: '按区域汇总的全球网络安全态势图',
    points: [
      { name: '北美区', x: 23, y: 42, label: '已处置事件', value: '384 起' },
      { name: '欧洲区', x: 49, y: 35, label: '已处置事件', value: '302 起' },
      { name: '亚太区', x: 72, y: 53, label: '已处置事件', value: '742 起' },
    ],
    ...sceneReadings['cyber-sec'],
  },
  'smart-park': {
    name: '智慧园区', icon: Landmark, accent: '#66deea', image: park, ratio: 16 / 9,
    alt: '园区研发楼、办公楼和中央道路的建筑模型',
    points: [
      { name: '研发大楼', x: 32, y: 39, label: '在楼人员', value: '2,264 人' },
      { name: '中心广场', x: 49, y: 68, label: '今日人流', value: '3,618 人次' },
      { name: '办公区', x: 72, y: 43, label: '设备在线率', value: '98%' },
    ],
    ...sceneReadings['smart-park'],
  },
};
