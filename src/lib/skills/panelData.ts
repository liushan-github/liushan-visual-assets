import type { DvDataChartProps } from '../components/DvDataChart';

// Illustrative values shared by the sandbox and the portable examples.
// No browser assets or live data are required by the command line runner.
type Stat = [label: string, value: string, trend: string];
type SceneReadings = {
  area: number[];
  waveform: number[];
  stats: Stat[];
  bars: [string, number][];
};

export const sceneReadings: Record<string, SceneReadings> = {
  'smart-city': {
    area: [72.1, 78.6, 76.2, 84.3, 81.6, 86.4, 92.1, 89.3, 94.6, 92.4, 96.3, 98.4],
    waveform: [12.7, 21.3, 38.7, 32.3, 20.1, 18.4, 29.2, 37.4, 42.1, 31.5, 23, 16.4, 24.5, 36.8, 26.4, 28.9, 37.6, 42.8],
    stats: [['今日事件', '1,268', '+36'], ['处置率', '99.2%', '+1.8%']],
    bars: [['中心城区', 98], ['滨江新区', 96], ['产业园区', 92], ['北部片区', 88], ['东部片区', 86], ['南部片区', 83]],
  },
  'smart-energy': {
    area: [1260, 1154, 1592, 1721, 2890, 3170, 4068, 3974, 4508, 5341, 5128, 4820],
    waveform: [0.016, 0.02, 0.027, 0.024, 0.011, 0.006, 0.012, 0.009, 0.019, 0.023, 0.02, 0.016, 0.011, 0.02, 0.022, 0.031, 0.028, 0.02],
    stats: [['充电终端', '8,620', '+120'], ['储能容量', '5 GWh', '+6.2%']],
    bars: [['一号电站', 96], ['二号电站', 91], ['三号电站', 85], ['四号电站', 78], ['五号电站', 71]],
  },
  'aerospace-ops': {
    area: [11.4, 16.7, 20.4, 19.8, 16.4, 18.9, 20.3, 24.1, 23.7, 21.3, 23.8, 24.6],
    waveform: [0.001, 0.002, 0.005, 0.008, 0.004, 0.003, 0.002, 0.001, 0.002, 0.006, 0.007, 0.005, 0.003, 0.004, 0.007, 0.005, 0.002, 0.004],
    stats: [['在轨卫星', '36', '全部在线'], ['待发指令', '128', '6 个批次']],
    bars: [['西北地面站', 92], ['华北地面站', 86], ['华东站点', 80], ['西南地面站', 75], ['华南地面站', 72], ['沿海站点', 66]],
  },
  'ai-compute': {
    area: [1.62, 1.97, 2.4, 2.51, 2.36, 2.55, 2.63, 2.61, 2.74, 2.78, 2.69, 2.84],
    waveform: [3.96, 3.21, 2.91, 2.95, 2.51, 2.42, 2.14, 1.91, 1.86, 1.93, 1.77, 1.58, 1.41, 1.33, 1.28, 1.26, 1.22, 1.182],
    stats: [['训练作业', '182', '运行中'], ['等待调度', '24', '平均 3 分']],
    bars: [['Pod 01', 97], ['Pod 02', 95], ['Pod 03', 94], ['Pod 04', 93], ['Pod 05', 92], ['Pod 06', 89], ['Pod 07', 87], ['Pod 08', 84]],
  },
  'cyber-sec': {
    area: [151.4, 124.1, 208.4, 322.6, 217.1, 208.1, 284.7, 261.8, 358.9, 316.6, 277.3, 318.4],
    // The frequency plot shows request volume, the headline shows the pass rate.
    waveform: [1824, 1281, 1148, 1503, 2112, 2851, 2091, 1424, 1804, 2810, 3531, 2446, 1945, 1833, 2719, 3018, 2203, 1924],
    stats: [['资产总量', '6,412', '已纳管'], ['在线终端', '6,380', '99.5%']],
    bars: [['异常登录', 38], ['扫描探测', 27], ['恶意流量', 19], ['可疑请求', 11], ['其他事件', 5]],
  },
  'smart-park': {
    area: [105, 162, 311, 849, 2642, 3981, 4628, 4872, 5613, 6815, 7967, 8624],
    waveform: [452, 409, 411, 435, 495, 627, 814, 1236, 1580, 1702, 1680, 1788, 1542, 1353, 1464, 1708, 1749, 1842],
    stats: [['待处理', '6', '无超时'], ['按时办结率', '97.9%', '+2.6%']],
    bars: [['研发楼', 99], ['办公区', 98], ['生活区', 96], ['体育场', 93], ['园区车库', 91]],
  },
};

const highlights: Record<string, Stat[]> = {
  'smart-city': [['平均响应', '142ms', '-18ms'], ['空间精度', '99.96%', '0 异常']],
  'smart-energy': [['减排量', '3.42 万吨', '+22%'], ['供电可靠率', '99.99%', '稳定']],
  'aerospace-ops': [['丢包率', '0', 'CRC OK'], ['轨高', '542.8 km', '±0.01°']],
  'ai-compute': [['活跃加速卡', '10,240', '99.92%'], ['RDMA 延迟', '1.8μs', '零拥塞']],
  'cyber-sec': [['未修复漏洞', '0', '安全'], ['封禁源 IP 段', '42', '实时更新']],
  'smart-park': [['今日已办结', '48', '+8 件'], ['空间利用率', '92.8%', '+1.6%']],
};

type ExampleProps = Pick<DvDataChartProps, 'series' | 'bars' | 'metrics'>;

export function examplePanelData(scenarioId: string, chartType: string): ExampleProps {
  if (!Object.hasOwnProperty.call(sceneReadings, scenarioId)) return {};
  const source = sceneReadings[scenarioId];
  if (chartType === 'bars') return { bars: source.bars };
  if (chartType === 'area' || chartType === 'waveform') return { series: source[chartType] };
  if (chartType === 'kpi-grid') {
    return { metrics: [...highlights[scenarioId], ...source.stats].map(([k, v, sub]) => ({ k, v, sub })) };
  }
  return {};
}
