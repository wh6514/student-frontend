<template>
  <div id="app">
    <div class="container">
      <h1>📚 学生成绩管理系统</h1>
      
      <!-- 添加表单 -->
      <div class="add-form">
        <h2>添加学生</h2>
        <input 
          v-model="newStudent.name" 
          placeholder="姓名"
          @keyup.enter="addStudent"
        >
        <input 
          v-model.number="newStudent.score" 
          type="number" 
          placeholder="成绩"
          @keyup.enter="addStudent"
        >
        <button @click="addStudent">➕ 添加</button>
      </div>

      <!-- 排序按钮 -->
      <div class="sort-buttons">
        <button @click="sortType = 'desc'" :class="{active: sortType === 'desc'}">
          📉 高分在前
        </button>
        <button @click="sortType = 'asc'" :class="{active: sortType === 'asc'}">
          📈 低分在前
        </button>
        <button @click="sortType = 'none'" :class="{active: sortType === 'none'}">
          📋 默认顺序
        </button>
      </div>

      <!-- 学生表格 -->
      <table>
        <thead>
          <tr>
            <th>姓名</th>
            <th>成绩</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(student, index) in sortedStudents" :key="index">
            <td>{{ student.name }}</td>
            <td>
              <span :class="{'score-high': student.score >= 90, 'score-low': student.score < 60}">
                {{ student.score }}
              </span>
            </td>
            <td>
              <button @click="deleteStudent(index)" class="delete-btn">🗑️ 删除</button>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- 统计信息 -->
      <div class="stats">
        <p>📊 平均分: {{ averageScore }} 分</p>
        <p>👨‍🎓 学生总数: {{ students.length }} 人</p>
      </div>
    </div>
  </div>
</template>

<script>
import axios from 'axios'

export default {
  name: 'App',
  data() {
    return {
      students: [],
      newStudent: {
        name: '',
        score: 0
      },
      sortType: 'none'  // none, asc, desc
    }
  },
  computed: {
    sortedStudents() {
      if (this.sortType === 'asc') {
        return [...this.students].sort((a, b) => a.score - b.score)
      } else if (this.sortType === 'desc') {
        return [...this.students].sort((a, b) => b.score - a.score)
      }
      return this.students
    },
    averageScore() {
      if (this.students.length === 0) return 0
      const sum = this.students.reduce((s, student) => s + student.score, 0)
      return (sum / this.students.length).toFixed(1)
    }
  },
  mounted() {
    this.loadStudents()
  },
  methods: {
    async loadStudents() {
      try {
        const response = await axios.get('http://localhost:5001/api/students')
        this.students = response.data
      } catch (error) {
        console.error('加载失败:', error)
      }
    },
    async addStudent() {
      if (!this.newStudent.name || !this.newStudent.score) {
        alert('请填写完整信息')
        return
      }
      try {
        await axios.post('http://localhost:5001/api/students', this.newStudent)
        this.newStudent = { name: '', score: 0 }
        this.loadStudents()
      } catch (error) {
        console.error('添加失败:', error)
      }
    },
    async deleteStudent(index) {
      if (confirm('确定要删除吗？')) {
        try {
          await axios.delete(`http://localhost:5001/api/students/${index}`)
          this.loadStudents()
        } catch (error) {
          console.error('删除失败:', error)
        }
      }
    }
  }
}
</script>

<style scoped>
.container {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
  font-family: 'Segoe UI', Arial, sans-serif;
}

h1 {
  color: #4CAF50;
  text-align: center;
}

.add-form {
  background: #f5f5f5;
  padding: 20px;
  border-radius: 8px;
  margin-bottom: 20px;
}

.add-form input {
  padding: 8px;
  margin-right: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.add-form button, .sort-buttons button {
  background: #4CAF50;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
}

.sort-buttons {
  margin-bottom: 20px;
}

.sort-buttons button {
  background: #2196F3;
  margin-right: 10px;
}

.sort-buttons button.active {
  background: #ff9800;
}

table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 20px;
}

th, td {
  border: 1px solid #ddd;
  padding: 12px;
  text-align: left;
}

th {
  background: #4CAF50;
  color: white;
}

.score-high {
  color: #4CAF50;
  font-weight: bold;
}

.score-low {
  color: #f44336;
  font-weight: bold;
}

.delete-btn {
  background: #f44336;
  color: white;
  border: none;
  padding: 4px 8px;
  border-radius: 4px;
  cursor: pointer;
}

.stats {
  background: #e3f2fd;
  padding: 15px;
  border-radius: 8px;
  margin-top: 20px;
}

.stats p {
  margin: 5px 0;
}
</style>