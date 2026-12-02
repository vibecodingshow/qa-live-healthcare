import { reactive } from 'vue';
import dayjs from 'dayjs';
import doctorData from '../data/doctor-user-list.json';
import patientData from '../data/patient-user.json';
import questionData from '../data/question-list.json';
import appointmentData from '../data/appointment-list.json';

export interface Doctor {
  id: string;
  username: string;
  password: string;
  name: string;
  title: string;
  department: string;
  avatar: string;
  experience: string;
  specialties: string[];
  isActive: boolean;
}

export interface Patient {
  id: string;
  name: string;
  birthday: string;
  phone: string;
  gender: string;
}

export interface Question {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  question: string;
  submitTime: string;
  status: 'pending' | 'answered';
  answer: string | null;
  answerTime: string | null;
}

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  date: string;
  timeSlot: string;
  reason: string;
  status: AppointmentStatus;
  createTime: string;
  cancelTime: string | null;
}

export const APPOINTMENT_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
] as const;

export const MAX_APPOINTMENT_DAYS = 14;

function isAppointmentTimeSlot(timeSlot: string): boolean {
  return (APPOINTMENT_TIME_SLOTS as readonly string[]).includes(timeSlot);
}

function isDateBookable(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }
  const target = dayjs(date);
  if (!target.isValid() || target.format('YYYY-MM-DD') !== date) {
    return false;
  }
  const today = dayjs().startOf('day');
  const lastBookableDay = dayjs().add(MAX_APPOINTMENT_DAYS, 'day').endOf('day');
  return !target.isBefore(today) && !target.isAfter(lastBookableDay);
}

interface State {
  doctors: Doctor[];
  patients: Patient[];
  questions: Question[];
  appointments: Appointment[];
  currentDoctor: Doctor | null;
  currentPatient: Patient | null;
}

const state = reactive<State>({
  doctors: doctorData as Doctor[],
  patients: patientData as Patient[],
  questions: questionData as Question[],
  appointments: appointmentData as Appointment[],
  currentDoctor: null,
  currentPatient: null,
});

function getNonCancelledAppointmentsBySlot(
  doctorId: string,
  date: string,
  timeSlot: string
): Appointment[] {
  return state.appointments.filter(
    appointment =>
      appointment.doctorId === doctorId &&
      appointment.date === date &&
      appointment.timeSlot === timeSlot &&
      appointment.status !== 'cancelled'
  );
}

export const store = {
  state,

  loginDoctor(username: string, password: string): Doctor | null {
    const doctor = state.doctors.find(
      d => d.username === username && d.password === password
    );
    if (doctor) {
      state.currentDoctor = doctor;
      return doctor;
    }
    return null;
  },

  logoutDoctor() {
    state.currentDoctor = null;
  },

  verifyPatient(name: string, birthday: string): Patient {
    let patient = state.patients.find(
      p => p.name === name && p.birthday === birthday
    );

    if (!patient) {
      patient = {
        id: `patient${Date.now()}`,
        name,
        birthday,
        phone: '',
        gender: '',
      };
      state.patients.push(patient);
    }

    state.currentPatient = patient;
    return patient;
  },

  logoutPatient() {
    state.currentPatient = null;
  },

  getQuestionsByDoctor(doctorId: string): Question[] {
    return state.questions.filter(q => q.doctorId === doctorId);
  },

  getQuestionsByPatient(patientId: string): Question[] {
    return state.questions.filter(q => q.patientId === patientId);
  },

  getAppointmentsByPatient(patientId: string): Appointment[] {
    return state.appointments.filter(a => a.patientId === patientId);
  },

  getAppointmentsByDoctor(doctorId: string): Appointment[] {
    return state.appointments.filter(a => a.doctorId === doctorId);
  },

  getAppointmentById(id: string): Appointment | undefined {
    return state.appointments.find(a => a.id === id);
  },

  getAppointmentsBySlot(doctorId: string, date: string, timeSlot: string): Appointment[] {
    return getNonCancelledAppointmentsBySlot(doctorId, date, timeSlot);
  },

  isSlotAvailable(doctorId: string, date: string, timeSlot: string): boolean {
    return getNonCancelledAppointmentsBySlot(doctorId, date, timeSlot).length === 0;
  },

  getAvailableTimeSlots(doctorId: string, date: string): string[] {
    return APPOINTMENT_TIME_SLOTS.filter(
      slot => getNonCancelledAppointmentsBySlot(doctorId, date, slot).length === 0
    );
  },

  isBookableDate(date: string): boolean {
    return isDateBookable(date);
  },

  addAppointment(
    payload: Omit<Appointment, 'id' | 'createTime' | 'status' | 'cancelTime'>
  ): Appointment | null {
    const doctor = state.doctors.find(d => d.id === payload.doctorId);
    if (!doctor || !doctor.isActive) {
      return null;
    }
    if (!isDateBookable(payload.date)) {
      return null;
    }
    if (!isAppointmentTimeSlot(payload.timeSlot)) {
      return null;
    }
    if (
      getNonCancelledAppointmentsBySlot(
        payload.doctorId,
        payload.date,
        payload.timeSlot
      ).length > 0
    ) {
      return null;
    }
    if (payload.reason.trim() === '') {
      return null;
    }

    // 原型内不处理同一毫秒连续新增导致的 ID 冲突。
    const newAppointment: Appointment = {
      ...payload,
      id: `apt${Date.now()}`,
      status: 'pending',
      createTime: new Date().toISOString(),
      cancelTime: null,
    };
    state.appointments.push(newAppointment);
    return newAppointment;
  },

  confirmAppointment(id: string): boolean {
    const appointment = state.appointments.find(a => a.id === id);
    if (!appointment || appointment.status !== 'pending') {
      return false;
    }
    appointment.status = 'confirmed';
    return true;
  },

  completeAppointment(id: string): boolean {
    const appointment = state.appointments.find(a => a.id === id);
    if (!appointment || appointment.status !== 'confirmed') {
      return false;
    }
    appointment.status = 'completed';
    return true;
  },

  cancelAppointment(id: string): boolean {
    const appointment = state.appointments.find(a => a.id === id);
    if (!appointment) {
      return false;
    }
    if (appointment.status !== 'pending' && appointment.status !== 'confirmed') {
      return false;
    }
    const appointmentDate = dayjs(appointment.date);
    if (!appointmentDate.isValid() || appointmentDate.isBefore(dayjs().startOf('day'))) {
      return false;
    }
    appointment.status = 'cancelled';
    appointment.cancelTime = new Date().toISOString();
    return true;
  },

  addQuestion(question: Omit<Question, 'id' | 'submitTime' | 'status' | 'answer' | 'answerTime'>): Question {
    const newQuestion: Question = {
      ...question,
      id: `q${Date.now()}`,
      submitTime: new Date().toISOString(),
      status: 'pending',
      answer: null,
      answerTime: null,
    };
    state.questions.push(newQuestion);
    return newQuestion;
  },

  answerQuestion(questionId: string, answer: string) {
    const question = state.questions.find(q => q.id === questionId);
    if (question) {
      question.status = 'answered';
      question.answer = answer;
      question.answerTime = new Date().toISOString();
    }
  },

  markQuestionAsAnswered(questionId: string) {
    const question = state.questions.find(q => q.id === questionId);
    if (question) {
      question.status = 'answered';
      question.answer = '已口述解答';
      question.answerTime = new Date().toISOString();
    }
  },

  getDoctorByUsername(username: string): Doctor | undefined {
    return state.doctors.find(d => d.username === username);
  },

  getActiveDoctors(): Doctor[] {
    return state.doctors.filter(d => d.isActive);
  },

  getStatistics() {
    const totalDoctors = state.doctors.length;
    const totalQuestions = state.questions.length;
    const activeSessions = state.questions.filter(q => q.status === 'pending').length;
    const totalSessions = state.doctors.filter(d => d.isActive).length;

    return {
      totalDoctors,
      totalQuestions,
      activeSessions,
      totalSessions,
    };
  },
};
