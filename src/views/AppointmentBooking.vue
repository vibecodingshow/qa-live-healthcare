<template>
  <div class="appointment-booking">
    <div class="booking-container">
      <div v-if="!currentPatient" class="auth-section">
        <div class="auth-card">
          <h1>患者身份验证</h1>
          <p>请输入您的姓名和生日以验证身份</p>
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

          <a-alert
            message="提示"
            description="输入任意姓名和生日即可使用。首次输入会自动创建账户,再次输入相同信息即可登录。"
            type="info"
            show-icon
          />
        </div>
      </div>

      <div v-else class="booking-portal">
        <div class="portal-header">
          <div class="patient-info">
            <UserOutlined class="patient-icon-large" />
            <div>
              <h1>{{ currentPatient.name }} 的预约挂号</h1>
              <p>选择医生与线下门诊时间，提交后等待医生确认</p>
            </div>
          </div>
          <a-button @click="logoutPatient">
            <LogoutOutlined />
            切换用户
          </a-button>
        </div>

        <a-alert
          class="prototype-alert"
          message="原型演示，刷新后数据重置"
          type="warning"
          show-icon
        />

        <a-card class="booking-card" title="预约信息">
          <a-form
            :model="appointmentForm"
            layout="vertical"
            @finish="submitAppointment"
          >
            <a-form-item label="选择医生" name="doctorId">
              <a-select
                v-model:value="appointmentForm.doctorId"
                size="large"
                placeholder="请选择要预约的医生"
                style="width: 100%"
              >
                <a-select-option
                  v-for="doctor in activeDoctors"
                  :key="doctor.id"
                  :value="doctor.id"
                >
                  {{ doctor.name }} · {{ doctor.department }}
                </a-select-option>
              </a-select>
            </a-form-item>

            <a-row :gutter="16">
              <a-col :xs="24" :md="12">
                <a-form-item label="就诊日期" name="date">
                  <a-date-picker
                    v-model:value="appointmentForm.date"
                    size="large"
                    format="YYYY-MM-DD"
                    placeholder="请选择就诊日期"
                    style="width: 100%"
                    :disabled-date="disabledDate"
                  />
                </a-form-item>
              </a-col>
              <a-col :xs="24" :md="12">
                <a-form-item label="就诊时段" name="timeSlot">
                  <a-select
                    v-model:value="appointmentForm.timeSlot"
                    size="large"
                    placeholder="请选择就诊时段"
                    style="width: 100%"
                    :disabled="!appointmentForm.doctorId || !appointmentForm.date"
                  >
                    <a-select-option
                      v-for="slot in availableSlots"
                      :key="slot"
                      :value="slot"
                    >
                      {{ slot }}
                    </a-select-option>
                  </a-select>
                </a-form-item>
              </a-col>
            </a-row>

            <a-empty
              v-if="appointmentForm.doctorId && appointmentForm.date && availableSlots.length === 0"
              description="当前日期暂无可预约时段"
            />

            <a-form-item label="就诊事由" name="reason">
              <a-textarea
                v-model:value="appointmentForm.reason"
                :rows="4"
                placeholder="请简要描述就诊事由..."
              />
            </a-form-item>

            <a-form-item>
              <a-button
                type="primary"
                html-type="submit"
                size="large"
                block
                :loading="submitting"
              >
                提交预约
              </a-button>
            </a-form-item>
          </a-form>
        </a-card>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { message } from 'ant-design-vue';
import type { Dayjs } from 'dayjs';
import { UserOutlined, LogoutOutlined } from '@ant-design/icons-vue';
import { store } from '../store';

const route = useRoute();
const router = useRouter();

const currentPatient = computed(() => store.state.currentPatient);
const activeDoctors = computed(() => store.getActiveDoctors());

const authForm = reactive({
  name: '',
  birthday: null as Dayjs | null,
});

const authRules = {
  name: [{ required: true, message: '请输入姓名' }],
  birthday: [{ required: true, message: '请选择生日' }],
};

const appointmentForm = reactive({
  doctorId: '',
  date: null as Dayjs | null,
  timeSlot: undefined as string | undefined,
  reason: '',
});

const submitting = ref(false);

const availableSlots = computed(() => {
  if (!appointmentForm.doctorId || !appointmentForm.date) {
    return [];
  }
  return store.getAvailableTimeSlots(
    appointmentForm.doctorId,
    appointmentForm.date.format('YYYY-MM-DD')
  );
});

watch(
  () => [appointmentForm.doctorId, appointmentForm.date],
  () => {
    appointmentForm.timeSlot = undefined;
  }
);

onMounted(() => {
  const doctorUsername = String(route.params.doctorUsername || '');
  if (!doctorUsername) {
    return;
  }
  const doctor = store.getDoctorByUsername(doctorUsername);
  if (doctor && doctor.isActive) {
    appointmentForm.doctorId = doctor.id;
  } else {
    message.error('该医生暂不可预约');
  }
});

const disabledDate = (date: Dayjs) => {
  return !store.isBookableDate(date.format('YYYY-MM-DD'));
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
  appointmentForm.date = null;
  appointmentForm.timeSlot = undefined;
  appointmentForm.reason = '';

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

const submitAppointment = () => {
  if (submitting.value) {
    return;
  }
  if (!appointmentForm.doctorId || !appointmentForm.date || !appointmentForm.timeSlot) {
    message.error('请选择医生、日期与时段');
    return;
  }
  if (!appointmentForm.reason.trim()) {
    message.error('请输入就诊事由');
    return;
  }

  const patient = currentPatient.value;
  const doctor = store.state.doctors.find(d => d.id === appointmentForm.doctorId);
  const date = appointmentForm.date.format('YYYY-MM-DD');
  const timeSlot = appointmentForm.timeSlot;

  if (!patient || !doctor) {
    message.error('预约失败，请检查医生与患者信息');
    return;
  }

  if (!store.isSlotAvailable(doctor.id, date, timeSlot)) {
    message.error('该时段已被预约，请选择其他时段');
    return;
  }

  submitting.value = true;

  setTimeout(() => {
    const result = store.addAppointment({
      patientId: patient.id,
      patientName: patient.name,
      doctorId: doctor.id,
      doctorName: doctor.name,
      date,
      timeSlot,
      reason: appointmentForm.reason,
    });

    if (!result) {
      message.error('预约失败，请检查医生、日期与时段');
    } else {
      message.success('预约提交成功，请等待医生确认（原型演示，刷新后数据重置）');
      appointmentForm.date = null;
      appointmentForm.timeSlot = undefined;
      appointmentForm.reason = '';
      router.push('/appointments');
    }

    submitting.value = false;
  }, 500);
};
</script>

<style scoped>
.appointment-booking {
  min-height: calc(100vh - 64px);
  padding-top: 64px;
  background: #f0f2f5;
}

.booking-container {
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

.booking-portal {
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

.prototype-alert {
  margin: 24px 24px 0;
}

.booking-card {
  margin: 24px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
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

  .prototype-alert {
    margin: 16px 16px 0;
  }

  .booking-card {
    margin: 16px;
  }
}
</style>
