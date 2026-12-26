import { rain } from './plugin.ts';
export const words = rain.messages({
  en: {
    title: 'Rain station', view: 'Readings', read: 'Read', write: 'Record',
    id: 'Observation ID', mm: 'Interval (mm)', save: 'Record rain',
    hint: 'One station per register. Use 1–24 letters, digits or dashes and 0–1000 whole mm. Limit 100 rows.',
    conflict: 'This ID has a different reading. Check the original.',
    stale: 'A reading arrived first. Check the register, then try again.',
    full: 'This register is full. Start a new batch.', bad: 'Invalid observation.'
  },
  zh: {
    title: '雨量站', view: '观测', read: '读取', write: '登记',
    id: '观测编号', mm: '时段雨量（毫米）', save: '登记雨量',
    hint: '每份台账对应一个站。编号用 1–24 位英文字母、数字或短横线，雨量为 0–1000 整数毫米。最多 100 笔。',
    conflict: '同一编号已有不同读数，请查看原始观测。', stale: '有人先登记了，请核对最新台账后再试。',
    full: '本台账已满，请新建批次。', bad: '观测数据不合规。'
  }
});
