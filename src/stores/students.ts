import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import axios from 'axios'

const API_BASE = 'http://localhost:5001/api'

export interface Student {
  id: number
  name: string
  score: number
}

export interface Stats {
  total: number
  avg_score: number
  highest: number
  lowest: number
  segments: Record<string, number>
}

export const useStudentStore = defineStore('students', () => {
  const students = ref<Student[]>([])
  const stats = ref<Stats | null>(null)
  const loading = ref(false)
  const sortType = ref<'none' | 'asc' | 'desc'>('none')

  // 排序后的学生列表
  const sortedStudents = computed(() => {
    const list = [...students.value]
    if (sortType.value === 'asc') {
      return list.sort((a, b) => a.score - b.score)
    } else if (sortType.value === 'desc') {
      return list.sort((a, b) => b.score - a.score)
    }
    return list
  })

  // 加载学生列表
  async function fetchStudents() {
    loading.value = true
    try {
      const res = await axios.get<Student[]>(`${API_BASE}/students`)
      students.value = res.data
    } catch (error) {
      console.error('加载学生列表失败:', error)
    } finally {
      loading.value = false
    }
  }

  // 加载统计信息
  async function fetchStats() {
    try {
      const res = await axios.get<Stats>(`${API_BASE}/stats`)
      stats.value = res.data
    } catch (error) {
      console.error('加载统计信息失败:', error)
    }
  }

  // 添加学生
  async function addStudent(name: string, score: number) {
    try {
      await axios.post(`${API_BASE}/students`, { name, score })
      await fetchStudents()
      await fetchStats()
    } catch (error) {
      console.error('添加失败:', error)
    }
  }

  // 编辑学生
  async function updateStudent(id: number, name: string, score: number) {
    try {
      await axios.put(`${API_BASE}/students/${id}`, { name, score })
      await fetchStudents()
      await fetchStats()
    } catch (error) {
      console.error('编辑失败:', error)
    }
  }

  // 删除学生
  async function deleteStudent(id: number) {
    try {
      await axios.delete(`${API_BASE}/students/${id}`)
      await fetchStudents()
      await fetchStats()
    } catch (error) {
      console.error('删除失败:', error)
    }
  }

  return {
    students,
    stats,
    loading,
    sortType,
    sortedStudents,
    fetchStudents,
    fetchStats,
    addStudent,
    updateStudent,
    deleteStudent,
  }
})
