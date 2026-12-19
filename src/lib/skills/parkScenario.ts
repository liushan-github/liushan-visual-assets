import { scenarioPreset } from './scenarioPreset';

export const PARK_SCENARIO = scenarioPreset({
  id: 'smart-park',
  name: '智慧园区运营中心',
  industry: '智慧园区 / 资产运维',
  themeId: 'campus-jade',
  headerVariant: 'skyline',
  headerTitle: '智慧园区运营中心',
  headerSubtitle: 'SMART CAMPUS OPERATIONS CENTER',
  leftText: '园区综合管理平台',
  rightText: 'SYNC 12ms',
  statusText: 'ONLINE',
  defaultFrameVariant: 'crystal-float',
  decorationVariant: 'corner-hud',
  loadingVariant: 'segmented-ring',
  modules: [
    {
      id: 'p1', title: '园区人流趋势', subtitle: 'CAMPUS FOOTFALL',
      badge: '今日', chartType: 'area',
      metricValue: '8,624', metricUnit: '人次', trend: '+6.2%',
    },
    {
      id: 'p2', title: '分区设备在线率', subtitle: 'DEVICE AVAILABILITY',
      badge: '5 个分区', chartType: 'bars',
      metricValue: '1,286', metricUnit: '在线设备', trend: '+12',
    },
    {
      id: 'p3', title: '园区空间总览', subtitle: 'CAMPUS DIGITAL TWIN',
      badge: '在线', chartType: 'radar-map',
      metricValue: '92.8%', metricUnit: '空间利用率', trend: '+1.6%',
    },
    {
      id: 'p4', title: '实时电力负荷', subtitle: 'POWER DEMAND',
      badge: '今日', chartType: 'waveform',
      metricValue: '1,842', metricUnit: 'kW', trend: '-3.4%',
    },
    {
      id: 'p5', title: '停车资源占用率', subtitle: 'PARKING OCCUPANCY',
      badge: '正常', chartType: 'gauge',
      metricValue: '72.6%', metricUnit: '车位占用', trend: '+2.3%',
    },
    {
      id: 'p6', title: '设施工单处置', subtitle: 'FACILITY WORK ORDERS',
      badge: '同步完成', chartType: 'kpi-grid',
      metricValue: '48', metricUnit: '今日已办结', trend: '+8 件',
    },
  ],
});
