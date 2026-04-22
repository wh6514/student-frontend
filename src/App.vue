<script setup lang="ts">
import { ref, onMounted, nextTick, watch } from 'vue'
import { useStudentStore } from './stores/students'
import * as echarts from 'echarts'
import * as XLSX from 'xlsx'

const store = useStudentStore()

// 添加表单
const newName = ref('')
const newScore = ref<number | null>(null)

// 编辑相关
const editingId = ref<number | null>(null)
const editName = ref('')
const editScore = ref<number | null>(null)

// 图表引用
const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null

onMounted(async () => {
  await store.fetchStudents()
  await store.fetchStats()
  await nextTick()
  initChart()
})

// 监听数据变化更新图表
watch(() => store.stats, () => {
  updateChart()
}, { deep: true })

// 初始化 ECharts
function initChart() {
  if (chartRef.value) {
    chartInstance = echarts.init(chartRef.value)
    updateChart()
    window.addEventListener('resize', () => chartInstance?.resize())
  }
}

// 更新图表数据
function updateChart() {
  if (!chartInstance || !store.stats) return
  const segments = store.stats.segments
  chartInstance.setOption({
    title: { text: '成绩分布图', left: 'center', textStyle: { fontSize: 16 } },
    tooltip: { trigger: 'item', formatter: '{b}: {c}人 ({d}%)' },
    legend: { bottom: 0 },
    series: [{
      type: 'pie',
      radius: ['40%', '70%'],
      avoidLabelOverlap: true,
      itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 2 },
      label: { show: true, formatter: '{b}\n{c}人' },
      data: [
        { value: segments['优秀(90-100)'], name: '优秀(90-100)', itemStyle: { color: '#4CAF50' } },
        { value: segments['良好(80-89)'], name: '良好(80-89)', itemStyle: { color: '#2196F3' } },
        { value: segments['中等(70-79)'], name: '中等(70-79)', itemStyle: { color: '#FF9800' } },
        { value: segments['及格(60-69)'], name: '及格(60-69)', itemStyle: { color: '#9C27B0' } },
        { value: segments['不及格(<60)'], name: '不及格(<60)', itemStyle: { color: '#f44336' } },
      ].filter(d => d.value > 0),
    }],
  })
}

// 添加学生
async function handleAdd() {
  if (!newName.value.trim() || newScore.value === null) {
    alert('请填写完整信息')
    return
  }
  await store.addStudent(newName.value.trim(), newScore.value)
  newName.value = ''
  newScore.value = null
}

// 开始编辑
function startEdit(id: number, name: string, score: number) {
  editingId.value = id
  editName.value = name
  editScore.value = score
}

// 取消编辑
function cancelEdit() {
  editingId.value = null
}

// 保存编辑
async function saveEdit() {
  if (editingId.value !== null && editName.value.trim() && editScore.value !== null) {
    await store.updateStudent(editingId.value, editName.value.trim(), editScore.value)
    editingId.value = null
  }
}

// 删除学生
async function handleDelete(id: number) {
  if (confirm('确定要删除该学生吗？')) {
    await store.deleteStudent(id)
  }
}

// 导出 Excel
function exportExcel() {
  const data = store.sortedStudents.map(s => ({
    '姓名': s.name,
    '成绩': s.score,
  }))
  const ws = XLSX.utils.json_to_sheet(data)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '学生成绩')
  XLSX.writeFile(wb, '学生成绩表.xlsx')
}
</script>

<template>
  <div class="app-wrapper">
    <header class="app-header">
      <h1>学生成绩管理系统</h1>
    </header>

    <main class="main-content">
      <!-- 统计卡片 -->
      <div class="stats-cards" v-if="store.stats">
        <div class="stat-card">
          <div class="stat-value">{{ store.stats.total }}</div>
          <div class="stat-label">学生总数</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ store.stats.avg_score }}</div>
          <div class="stat-label">平均分</div>
        </div>
        <div class="stat-card highlight-green">
          <div class="stat-value">{{ store.stats.highest }}</div>
          <div class="stat-label">最高分</div>
        </div>
        <div class="stat-card highlight-red">
          <div class="stat-value">{{ store.stats.lowest }}</div>
          <div class="stat-label">最低分</div>
        </div>
      </div>

      <!-- 添加表单 -->
      <div class="card add-form">
        <h2>添加学生</h2>
        <div class="form-row">
          <input v-model="newName" placeholder="姓名" @keyup.enter="handleAdd" class="input" />
          <input v-model.number="newScore" type="number" placeholder="成绩" @keyup.enter="handleAdd" class="input" />
          <button @click="handleAdd" class="btn btn-primary">添加</button>
        </div>
      </div>

      <!-- 操作栏 -->
      <div class="toolbar">
        <div class="sort-group">
          <button @click="store.sortType = 'desc'" :class="['btn', store.sortType === 'desc' ? 'btn-active' : 'btn-outline']">高分在前</button>
          <button @click="store.sortType = 'asc'" :class="['btn', store.sortType === 'asc' ? 'btn-active' : 'btn-outline']">低分在前</button>
          <button @click="store.sortType = 'none'" :class="['btn', store.sortType === 'none' ? 'btn-active' : 'btn-outline']">默认顺序</button>
        </div>
        <button @click="exportExcel" class="btn btn-success" :disabled="store.students.length === 0">导出 Excel</button>
      </div>

      <!-- 学生表格 -->
      <div class="card">
        <table v-if="store.sortedStudents.length > 0">
          <thead>
            <tr>
              <th>姓名</th>
              <th>成绩</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="student in store.sortedStudents" :key="student.id">
              <td v-if="editingId !== student.id">{{ student.name }}</td>
              <td v-else><input v-model="editName" class="input input-sm" /></td>

              <td v-if="editingId !== student.id">
                <span :class="['score-badge', student.score >= 90 ? 'score-excellent' : student.score >= 80 ? 'score-good' : student.score >= 60 ? 'score-pass' : 'score-fail']">
                  {{ student.score }}
                </span>
              </td>
              <td v-else><input v-model.number="editScore" type="number" class="input input-sm" /></td>

              <td v-if="editingId !== student.id" class="action-cell">
                <button @click="startEdit(student.id, student.name, student.score)" class="btn btn-sm btn-info">编辑</button>
                <button @click="handleDelete(student.id)" class="btn btn-sm btn-danger">删除</button>
              </td>
              <td v-else class="action-cell">
                <button @click="saveEdit" class="btn btn-sm btn-success">保存</button>
                <button @click="cancelEdit" class="btn btn-sm btn-outline">取消</button>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-else class="empty-state">暂无学生数据，请添加</div>
      </div>

      <!-- 图表区域 -->
      <div class="card" v-if="store.stats && store.stats.total > 0">
        <div ref="chartRef" class="chart-container"></div>
      </div>
    </main>
  </div>
</template>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  background: #f0f2f5;
  font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  color: #333;
}
</style>

<style scoped>
.app-wrapper {
  min-height: 100vh;
}

.app-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 24px;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0,0,0,0.15);
}

.app-header h1 {
  font-size: 24px;
  font-weight: 600;
}

.main-content {
  max-width: 900px;
  margin: 0 auto;
  padding: 24px 16px;
}

/* 统计卡片 */
.stats-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.stat-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  text-align: center;
  box-shadow: 0 1px 4px rgba(0,0,0,0.08);
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #333;
}

.stat-label {
  font-size: 13px;
  color: #999;
  margin-top: 4px;
}

.highlight-green .stat-value { color: #4CAF50; }
.highlight-red .stat-value { color: #f44336; }

/* 卡片 */
.card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 1px 4px rgba(0,0,0,0.08);
}

.card h2 {
  font-size: 16px;
  margin-bottom: 16px;
  color: #333;
}

/* 表单 */
.form-row {
  display: flex;
  gap: 12px;
  align-items: center;
}

.input {
  padding: 8px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  font-size: 14px;
  outline: none;
  transition: border-color 0.3s;
}

.input:focus {
  border-color: #667eea;
  box-shadow: 0 0 0 2px rgba(102,126,234,0.2);
}

.input-sm {
  padding: 4px 8px;
  width: 80px;
}

/* 按钮 */
.btn {
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
  font-weight: 500;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary { background: #667eea; color: white; }
.btn-primary:hover { background: #5a6fd6; }

.btn-success { background: #4CAF50; color: white; }
.btn-success:hover { background: #43a047; }

.btn-info { background: #2196F3; color: white; }
.btn-info:hover { background: #1e88e5; }

.btn-danger { background: #f44336; color: white; }
.btn-danger:hover { background: #e53935; }

.btn-outline { background: white; color: #666; border: 1px solid #d9d9d9; }
.btn-outline:hover { border-color: #667eea; color: #667eea; }

.btn-active { background: #667eea; color: white; }

.btn-sm { padding: 4px 10px; font-size: 12px; }

/* 工具栏 */
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.sort-group {
  display: flex;
  gap: 8px;
}

/* 表格 */
table {
  width: 100%;
  border-collapse: collapse;
}

th {
  background: #fafafa;
  padding: 12px;
  text-align: left;
  font-weight: 600;
  font-size: 13px;
  color: #666;
  border-bottom: 2px solid #f0f0f0;
}

td {
  padding: 12px;
  border-bottom: 1px solid #f5f5f5;
}

tr:hover td {
  background: #fafbff;
}

/* 成绩标签 */
.score-badge {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 600;
}

.score-excellent { background: #e8f5e9; color: #4CAF50; }
.score-good { background: #e3f2fd; color: #2196F3; }
.score-pass { background: #fff3e0; color: #FF9800; }
.score-fail { background: #ffebee; color: #f44336; }

/* 操作列 */
.action-cell {
  display: flex;
  gap: 6px;
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 40px;
  color: #999;
  font-size: 14px;
}

/* 图表 */
.chart-container {
  width: 100%;
  height: 350px;
}

/* 响应式 */
@media (max-width: 600px) {
  .stats-cards { grid-template-columns: repeat(2, 1fr); }
  .form-row { flex-direction: column; }
  .form-row .input { width: 100%; }
  .toolbar { flex-direction: column; gap: 12px; }
}
</style>
