<template>
  <div class="my-appointments">
    <div class="appointments-container">
      <div v-if="!currentPatient" class="auth-section">
        <div class="auth-card">
          <h1>患者身份验证</h1>
          <p>请输入您的姓名和生日以查看预约</p>
          <a-form
            :model="authForm"
            :rules="authRules"
            @finish="verifyPatient"
            layout="vertical"
          >
            <a-form-item label="姓名" name="name">
              <a-input
                v-model:value="authForm.name"
                size="large"
                placeholder="请输入您的姓名"
              >
                <template #prefix>
                  <UserOutlined />
                </template>
              </a-input>
            </a-form-item>

            <a-form-item label="生日" name="birthday">
              <a-date-picker
                v-model:value="authForm.birthday"
                size="large"
                format="YYYY-MM-DD"
                placeholder="请选择您的生日"
                style="width: 100%"
              />
            </a-form-item>

            <a-form-item>
              <a-button type="primary" html-type="submit" size="large" block>
                验证身份
              </a-button>
            </a-form-item>
          </a-form>

          <a-button block @click="goToBooking">
            <CalendarOutlined />
            去预约挂号
          </a-button>
        </div>
      </div>

      <div v-else class="appointments-portal">
        <div class="portal-header">
          <div class="patient-info">
            <UserOutlined class="patient-icon-large" />
            <div>
              <h1>{{ currentPatient.name }} 的预约</h1>
              <p>可查看线下门诊安排，并在允许范围内取消预约</p>
            </div>
          </div>
          <div class="portal-actions">
            <a-button type="primary" @click="goToBooking">
              <CalendarOutlined />
              预约挂号
            </a-button>
            <a-button @click="logoutPatient">
              <LogoutOutlined />
              切换用户
            </a-button>
          </div>
        </div>

        <div class="appointments-list">
          <a-empty v-if="myAppointments.length === 0" description="暂无预约记录" />

          <div v-else class="appointment-cards">
          <a-card
            v-for="appointment in myAppointments"
            :key="appointment.id"
            class="appointment-card"
          >
            <template #title>
              <div class="appointment-title">
                <span>{{ appointment.doctorName }} · {{ departmentOf(appointment) }}</span>
                <a-tag :color="statusColors[appointment.status]">
                  {{ statusLabels[appointment.status] }}
                </a-tag>
              </div>
            </template>

            <div class="appointment-detail">
              <p><strong>就诊日期:</strong> {{ appointment.date }}</p>
              <p><strong>就诊时段:</strong> {{ appointment.timeSlot }}</p>
              <p><strong>就诊事由:</strong> {{ appointment.reason }}</p>
              <p class="create-time">创建时间: {{ formatTime(appointment.createTime) }}</p>
            </div>

            <div class="appointment-actions">
              <a-button
                v-if="canCancel(appointment)"
                danger
                :loading="submitting && cancellingId === appointment.id"
                @click="confirmCancel(appointment)"
              >
                取消预约
              </a-button>
            </div>
          </a-card>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { message, Modal } from 'ant-design-vue';
import dayjs, { Dayjs } from 'dayjs';
import { UserOutlined, LogoutOutlined, CalendarOutlined } from '@ant-design/icons-vue';
import { store, Appointment, AppointmentStatus } from '../store';

const router = useRouter();

const currentPatient = computed(() => store.state.currentPatient);

const authForm = reactive({
  name: '',
  birthday: null as Dayjs | null,
});

const authRules = {
  name: [{ required: true, message: '请输入姓名' }],
  birthday: [{ required: true, message: '请选择生日' }],
};

const submitting = ref(false);
const cancellingId = ref<string | null>(null);

const statusLabels: Record<AppointmentStatus, string> = {
  pending: '待确认',
  confirmed: '已确认',
  completed: '已完成',
  cancelled: '已取消',
};

const statusColors: Record<AppointmentStatus, string> = {
  pending: 'orange',
  confirmed: 'blue',
  completed: 'green',
  cancelled: 'default',
};

const myAppointments = computed(() => {
  if (!currentPatient.value) {
    return [];
  }
  return store
    .getAppointmentsByPatient(currentPatient.value.id)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date) || a.timeSlot.localeCompare(b.timeSlot));
});

const departmentOf = (appointment: Appointment) => {
  return store.state.doctors.find(d => d.id === appointment.doctorId)?.department ?? '未知科室';
};

const canCancel = (appointment: Appointment) => {
  return (
    (appointment.status === 'pending' || appointment.status === 'confirmed') &&
    store.isBookableDate(appointment.date)
  );
};

const verifyPatient = () => {
  const birthday = authForm.birthday?.format('YYYY-MM-DD');
  if (!birthday) {
    message.error('请选择生日');
    return;
  }

  const existingPatientCount = store.state.patients.filter(
    p => p.name === authForm.name && p.birthday === birthday
  ).length;

  store.verifyPatient(authForm.name, birthday);

  if (existingPatientCount > 0) {
    message.success('验证成功,欢迎回来!');
  } else {
    message.success('首次登录,已为您创建账户!');
  }
};

const logoutPatient = () => {
  store.logoutPatient();
  message.success('已切换用户');
};

const goToBooking = () => {
  router.push('/appointment');
};

const formatTime = (time: string) => {
  return dayjs(time).format('YYYY-MM-DD HH:mm');
};

const confirmCancel = (appointment: Appointment) => {
  if (!canCancel(appointment) || submitting.value) {
    return;
  }

  Modal.confirm({
    title: '取消预约',
    content: '确定取消该预约吗？取消后时段将重新开放。',
    okText: '确认取消',
    cancelText: '再想想',
    onOk: () =>
      new Promise<void>(resolve => {
        if (submitting.value) {
          resolve();
          return;
        }
        submitting.value = true;
        cancellingId.value = appointment.id;

        setTimeout(() => {
          const success = store.cancelAppointment(appointment.id);
          if (success) {
            message.success('预约已取消，该时段已重新开放');
          } else {
            message.error('该预约当前无法取消');
          }
          submitting.value = false;
          cancellingId.value = null;
          resolve();
        }, 500);
      }),
  });
};
</script>

<style scoped>
.my-appointments {
  min-height: calc(100vh - 64px);
  padding-top: 64px;
  background: #f0f2f5;
}

.appointments-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
}

.auth-section {
  min-height: calc(100vh - 112px);
  display: flex;
  align-items: center;
  justify-content: center;
}

.auth-card {
  background: #fff;
  border-radius: 16px;
  padding: 48px;
  width: 100%;
  max-width: 450px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.auth-card h1 {
  font-size: 28px;
  font-weight: 700;
  color: #333;
  text-align: center;
  margin-bottom: 8px;
}

.auth-card > p {
  font-size: 16px;
  color: #666;
  text-align: center;
  margin-bottom: 32px;
}

.appointments-portal {
  background: #fff;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.portal-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  color: #fff;
}

.patient-info {
  display: flex;
  align-items: center;
  gap: 16px;
}

.patient-icon-large {
  font-size: 48px;
  color: #fff;
}

.patient-info h1 {
  font-size: 24px;
  font-weight: 600;
  color: #fff;
  margin: 0 0 4px;
}

.patient-info p {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.85);
  margin: 0;
}

.portal-actions {
  display: flex;
  gap: 12px;
}

.appointments-list {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.appointment-cards {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.appointment-card {
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.appointment-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.appointment-detail p {
  margin: 8px 0;
  color: #333;
  line-height: 1.6;
  word-break: break-all;
}

.appointment-detail .create-time {
  font-size: 12px;
  color: #999;
}

.appointment-actions {
  display: flex;
  justify-content: flex-end;
}

@media (max-width: 768px) {
  .auth-card {
    margin: 24px;
    padding: 32px 24px;
  }

  .portal-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .portal-actions {
    width: 100%;
    flex-direction: column;
  }

  .appointments-list {
    padding: 16px;
  }

  .appointment-actions {
    justify-content: stretch;
  }
}
</style>
