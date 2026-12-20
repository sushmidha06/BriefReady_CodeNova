<template>
  <div class="min-h-screen bg-[#030407] text-[#F5F7FF] relative overflow-hidden flex flex-col justify-between">
    <!-- BriefReady Ambient Cobalt & Light Lime Glows (matching HeroSection) -->
    <div
      class="pointer-events-none absolute -top-32 right-[8%] w-[620px] h-[620px] rounded-full bg-[#1558C9]/22 blur-[140px]"
    ></div>
    <div
      class="pointer-events-none absolute bottom-0 left-[-10%] w-[480px] h-[480px] rounded-full bg-[#BFE268]/10 blur-[130px]"
    ></div>

    <!-- Header matching Main Page Top Bar -->
    <header class="relative z-20 border-b border-white/10 bg-[#030407]/85 backdrop-blur-xl">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          @click="$emit('close')"
          class="flex items-center gap-3 text-left focus:outline-none"
        >
          <div class="w-9 h-9 rounded-xl bg-[#0B1120] border border-[#1558C9]/60 flex items-center justify-center">
            <span class="w-2.5 h-2.5 rounded-sm bg-[#BFE268] rotate-45 block shadow-[0_0_10px_#BFE268]"></span>
          </div>
          <div class="leading-tight">
            <div class="font-grotesk font-bold tracking-[0.14em] text-sm uppercase text-white">BRIEFREADY</div>
            <div class="text-[10px] font-mono-code tracking-[0.18em] text-[#7D8FB8] uppercase">Team CodeNova</div>
          </div>
        </button>

        <div class="flex items-center gap-2.5">
          <button
            type="button"
            @click="$emit('close')"
            class="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/15 bg-white/[0.03] text-xs font-medium text-[#DCE7FF] hover:border-[#BFE268] hover:text-[#BFE268] transition-colors"
          >
            <ArrowLeft class="w-3.5 h-3.5" />
            Main Page
          </button>

          <button
            type="button"
            @click="$emit('guest')"
            class="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#1558C9]/60 bg-[#1558C9]/15 text-xs font-medium text-[#CFE0FF] hover:border-[#BFE268] hover:text-[#BFE268] transition-colors"
          >
            Guest Workspace
            <ArrowRight class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>

    <!-- Editorial 2-Column Stage + Interactive 3D BriefReady Core -->
    <main class="relative z-10 flex-1 flex items-center py-8 lg:py-12">
      <div class="w-full max-w-7xl mx-auto px-4 sm:px-6">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <!-- Left Column: BriefReady Typography + Live 3D Orbital Sculpture -->
          <div class="lg:col-span-6 space-y-6">
            <div class="flex items-center gap-3">
              <span class="h-[1px] w-8 bg-[#BFE268]"></span>
              <span class="text-[10px] font-mono-code uppercase tracking-[0.26em] text-[#93A0C0]">
                Scrypt Auth • Optional Workspace Access
              </span>
            </div>

            <!-- Animated Editorial Display Headline (matching HeroSection serif + sans style) -->
            <transition
              mode="out-in"
              enter-active-class="transition duration-300 ease-out"
              enter-from-class="opacity-0 -translate-y-2"
              enter-to-class="opacity-100 translate-y-0"
              leave-active-class="transition duration-200 ease-in"
              leave-from-class="opacity-100 translate-y-0"
              leave-to-class="opacity-0 translate-y-2"
            >
              <h1 v-if="!isSignUp" key="h-login" class="leading-[0.95] tracking-tight">
                <span class="font-serif-display italic font-semibold text-5xl sm:text-6xl xl:text-7xl text-[#BFE268] block">
                  Welcome
                </span>
                <span class="font-grotesk font-medium text-4xl sm:text-5xl xl:text-6xl text-white block mt-1">
                  Back to
                </span>
                <span class="font-grotesk font-semibold text-4xl sm:text-5xl xl:text-6xl text-[#4B8BFF] block">
                  BriefReady
                </span>
              </h1>

              <h1 v-else key="h-signup" class="leading-[0.95] tracking-tight">
                <span class="font-serif-display italic font-semibold text-5xl sm:text-6xl xl:text-7xl text-[#BFE268] block">
                  Create
                </span>
                <span class="font-grotesk font-medium text-4xl sm:text-5xl xl:text-6xl text-white block mt-1">
                  Your New
                </span>
                <span class="font-grotesk font-semibold text-4xl sm:text-5xl xl:text-6xl text-[#4B8BFF] block">
                  Workspace
                </span>
              </h1>
            </transition>

            <p class="max-w-md text-sm text-[#A8B4D4] leading-relaxed">
              Sign in to keep your client workspace organized across sessions—or jump straight into BriefReady as a guest anytime.
            </p>

            <!-- Live 3D Orbital Core matching the Main Page -->
            <div class="hidden lg:block relative h-[270px] rounded-3xl border border-white/10 bg-[#050812]/50 overflow-hidden">
              <HeroCanvas3D ref="orbRef" />
            </div>
          </div>

          <!-- Right Column: Animated BriefReady Glass Form Surface -->
          <div class="lg:col-span-6 flex justify-center lg:justify-end">
            <div class="w-full max-w-[460px] glass-panel-lime rounded-3xl p-6 sm:p-8 space-y-6 relative overflow-hidden">
              <!-- Animated Gliding Pill Switcher -->
              <div class="relative grid grid-cols-2 p-1 rounded-full bg-[#030407] border border-white/10">
                <div
                  class="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-[#BFE268] transition-transform duration-300 ease-out"
                  :style="{ transform: isSignUp ? 'translateX(100%)' : 'translateX(0%)' }"
                ></div>
                <button
                  type="button"
                  @click="switchMode('login')"
                  class="relative z-10 py-2 text-xs font-bold uppercase tracking-wider rounded-full transition-colors"
                  :class="!isSignUp ? 'text-[#030407]' : 'text-[#93A0C0] hover:text-white'"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  @click="switchMode('signup')"
                  class="relative z-10 py-2 text-xs font-bold uppercase tracking-wider rounded-full transition-colors"
                  :class="isSignUp ? 'text-[#030407]' : 'text-[#93A0C0] hover:text-white'"
                >
                  Create Account
                </button>
              </div>

              <!-- Animated Alerts -->
              <div v-if="errorMsg" role="alert" class="p-3 rounded-xl bg-[#FF4D6D]/15 border border-[#FF4D6D]/45 text-xs text-[#FFB3C0]">
                {{ errorMsg }}
              </div>
              <div v-if="infoMsg" class="p-3 rounded-xl bg-[#BFE268]/12 border border-[#BFE268]/45 text-xs text-[#DFEEB3]">
                {{ infoMsg }}
              </div>

              <!-- Smooth Animatic Form Stage -->
              <transition
                mode="out-in"
                enter-active-class="transition duration-300 ease-out"
                enter-from-class="opacity-0 translate-x-4 scale-[0.98]"
                enter-to-class="opacity-100 translate-x-0 scale-100"
                leave-active-class="transition duration-200 ease-in"
                leave-from-class="opacity-100 translate-x-0 scale-100"
                leave-to-class="opacity-0 -translate-x-4 scale-[0.98]"
              >
                <!-- RESET PASSWORD FORM -->
                <form v-if="forgotMode" key="form-reset" @submit.prevent="submitReset" class="space-y-4">
                  <div class="space-y-1">
                    <h2 class="text-lg font-grotesk font-bold text-white">Reset Password</h2>
                    <p class="text-xs text-[#93A0C0]">Enter your registered email and choose a new password.</p>
                  </div>

                  <div>
                    <label for="reset-email" class="block text-[11px] font-mono-code uppercase tracking-wider text-[#93A0C0] mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="reset-email"
                      v-model="resetForm.email"
                      type="email"
                      required
                      placeholder="name@domain.com"
                      class="w-full rounded-xl bg-[#030407] border border-white/15 px-4 py-2.5 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268]"
                    />
                  </div>

                  <div>
                    <label for="reset-password" class="block text-[11px] font-mono-code uppercase tracking-wider text-[#93A0C0] mb-1.5">
                      New Password
                    </label>
                    <input
                      id="reset-password"
                      v-model="resetForm.newPassword"
                      type="password"
                      minlength="6"
                      required
                      placeholder="At least 6 characters"
                      class="w-full rounded-xl bg-[#030407] border border-white/15 px-4 py-2.5 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268]"
                    />
                  </div>

                  <div class="flex gap-2.5 pt-1">
                    <button
                      type="button"
                      @click="forgotMode = false; clearAlerts()"
                      class="flex-1 py-2.5 rounded-full border border-white/15 text-xs text-[#B8C7E8] hover:text-white"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      :disabled="submitting"
                      class="flex-1 lime-btn py-2.5 rounded-full text-xs font-bold uppercase tracking-wider"
                    >
                      {{ submitting ? 'Updating...' : 'Save Password' }}
                    </button>
                  </div>
                </form>

                <!-- SIGN IN FORM -->
                <form v-else-if="!isSignUp" key="form-login" @submit.prevent="submitLogin" class="space-y-4">
                  <div>
                    <label for="login-email" class="block text-[11px] font-mono-code uppercase tracking-wider text-[#93A0C0] mb-1.5">
                      Email Address
                    </label>
                    <div class="relative">
                      <Mail class="w-4 h-4 text-[#7D8FB8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="login-email"
                        name="email"
                        v-model="loginForm.email"
                        @focus="pulseOrb()"
                        type="email"
                        required
                        autocomplete="email"
                        placeholder="name@domain.com"
                        class="w-full rounded-xl bg-[#030407] border border-white/15 pl-10 pr-4 py-2.5 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268] transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label for="login-password" class="block text-[11px] font-mono-code uppercase tracking-wider text-[#93A0C0] mb-1.5">
                      Password
                    </label>
                    <div class="relative">
                      <Lock class="w-4 h-4 text-[#7D8FB8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="login-password"
                        name="password"
                        v-model="loginForm.password"
                        @focus="pulseOrb()"
                        :type="showPassword ? 'text' : 'password'"
                        required
                        autocomplete="current-password"
                        placeholder="••••••••"
                        class="w-full rounded-xl bg-[#030407] border border-white/15 pl-10 pr-10 py-2.5 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268] transition-all"
                      />
                      <button
                        type="button"
                        @click="showPassword = !showPassword"
                        class="p-1 text-[#7D8FB8] hover:text-white absolute right-3 top-1/2 -translate-y-1/2"
                        :aria-label="showPassword ? 'Hide password' : 'Show password'"
                      >
                        <EyeOff v-if="showPassword" class="w-4 h-4" />
                        <Eye v-else class="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div class="flex items-center justify-between text-xs">
                    <label class="inline-flex items-center gap-2 text-[#B8C7E8] cursor-pointer">
                      <input id="login-remember" v-model="loginForm.rememberMe" type="checkbox" class="accent-[#BFE268]" />
                      Remember me
                    </label>
                    <button
                      type="button"
                      @click="forgotMode = true; clearAlerts(); pulseOrb()"
                      class="text-[#93B8FF] hover:text-[#BFE268] transition-colors"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    :disabled="submitting"
                    class="lime-btn w-full py-3 rounded-full text-xs font-bold uppercase tracking-[0.18em] flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {{ submitting ? 'Signing In...' : 'Sign In' }}
                    <ArrowRight class="w-4 h-4" />
                  </button>
                </form>

                <!-- CREATE ACCOUNT FORM -->
                <form v-else key="form-signup" @submit.prevent="submitSignup" class="space-y-3.5">
                  <div>
                    <label for="signup-name" class="block text-[11px] font-mono-code uppercase tracking-wider text-[#93A0C0] mb-1">
                      Full Name
                    </label>
                    <div class="relative">
                      <User class="w-4 h-4 text-[#7D8FB8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="signup-name"
                        name="fullName"
                        v-model="signupForm.fullName"
                        @focus="pulseOrb()"
                        type="text"
                        required
                        autocomplete="name"
                        placeholder="Alex Mercer"
                        class="w-full rounded-xl bg-[#030407] border border-white/15 pl-10 pr-4 py-2 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268] transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label for="signup-email" class="block text-[11px] font-mono-code uppercase tracking-wider text-[#93A0C0] mb-1">
                      Email Address
                    </label>
                    <div class="relative">
                      <Mail class="w-4 h-4 text-[#7D8FB8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="signup-email"
                        name="email"
                        v-model="signupForm.email"
                        @focus="pulseOrb()"
                        type="email"
                        required
                        autocomplete="email"
                        placeholder="name@domain.com"
                        class="w-full rounded-xl bg-[#030407] border border-white/15 pl-10 pr-4 py-2 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268] transition-all"
                      />
                    </div>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label for="signup-password" class="block text-[11px] font-mono-code uppercase tracking-wider text-[#93A0C0] mb-1">
                        Password
                      </label>
                      <input
                        id="signup-password"
                        name="password"
                        v-model="signupForm.password"
                        @focus="pulseOrb()"
                        :type="showPassword ? 'text' : 'password'"
                        minlength="6"
                        required
                        autocomplete="new-password"
                        placeholder="Min 6 chars"
                        class="w-full rounded-xl bg-[#030407] border border-white/15 px-3.5 py-2 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268]"
                      />
                    </div>

                    <div>
                      <label for="signup-confirm" class="block text-[11px] font-mono-code uppercase tracking-wider text-[#93A0C0] mb-1">
                        Confirm
                      </label>
                      <input
                        id="signup-confirm"
                        name="confirmPassword"
                        v-model="signupForm.confirmPassword"
                        @focus="pulseOrb()"
                        :type="showPassword ? 'text' : 'password'"
                        minlength="6"
                        required
                        autocomplete="new-password"
                        placeholder="Repeat password"
                        class="w-full rounded-xl bg-[#030407] border border-white/15 px-3.5 py-2 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268]"
                      />
                    </div>
                  </div>

                  <label class="inline-flex items-center gap-2 text-xs text-[#B8C7E8] cursor-pointer">
                    <input id="signup-terms" v-model="signupForm.agreedTerms" type="checkbox" class="accent-[#BFE268]" />
                    I agree to the Terms &amp; Privacy Policy
                  </label>

                  <button
                    type="submit"
                    :disabled="submitting"
                    class="lime-btn w-full py-3 rounded-full text-xs font-bold uppercase tracking-[0.18em] flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {{ submitting ? 'Creating Account...' : 'Create Account' }}
                    <ArrowRight class="w-4 h-4" />
                  </button>
                </form>
              </transition>

              <!-- Google OAuth Option -->
              <div class="space-y-3 pt-1 border-t border-white/10">
                <div class="text-center text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#6F7EA6]">
                  Or continue with
                </div>

                <button
                  type="button"
                  @click="continueWithGoogle"
                  class="w-full py-2.5 rounded-full border border-[#1558C9]/55 bg-[#1558C9]/12 hover:border-[#BFE268] text-xs font-medium text-white flex items-center justify-center gap-2 transition-colors"
                >
                  <span class="w-4 h-4 rounded-full bg-white text-[#030407] font-bold text-[10px] flex items-center justify-center">G</span>
                  Continue with Google
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { reactive, ref, watch } from 'vue';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-vue-next';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import HeroCanvas3D from './HeroCanvas3D.vue';

const props = defineProps({
  initialMode: { type: String, default: 'login' }
});

const emit = defineEmits(['close', 'guest', 'authenticated']);

const ws = useWorkspaceStore();
const orbRef = ref(null);

const isSignUp = ref(props.initialMode === 'signup');
const forgotMode = ref(false);
const showPassword = ref(false);
const submitting = ref(false);
const errorMsg = ref('');
const infoMsg = ref('');

const loginForm = reactive({
  email: '',
  password: '',
  rememberMe: true
});

const signupForm = reactive({
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
  agreedTerms: true
});

const resetForm = reactive({
  email: '',
  newPassword: ''
});

watch(
  () => props.initialMode,
  (val) => {
    isSignUp.value = val === 'signup';
    forgotMode.value = false;
    clearAlerts();
  }
);

function pulseOrb() {
  orbRef.value?.triggerPulse?.();
}

function clearAlerts() {
  errorMsg.value = '';
  infoMsg.value = '';
}

function switchMode(mode) {
  isSignUp.value = mode === 'signup';
  forgotMode.value = false;
  clearAlerts();
  pulseOrb();
}

async function submitLogin() {
  clearAlerts();
  submitting.value = true;
  pulseOrb();
  try {
    const user = await ws.signIn(loginForm);
    emit('authenticated', user);
  } catch (e) {
    errorMsg.value = e.message;
  } finally {
    submitting.value = false;
  }
}

async function submitSignup() {
  clearAlerts();
  submitting.value = true;
  pulseOrb();
  try {
    const user = await ws.signUp(signupForm);
    emit('authenticated', user);
  } catch (e) {
    errorMsg.value = e.message;
  } finally {
    submitting.value = false;
  }
}

async function submitReset() {
  clearAlerts();
  submitting.value = true;
  pulseOrb();
  try {
    const data = await ws.resetPassword(resetForm);
    forgotMode.value = false;
    infoMsg.value = data.message || 'Password updated. Sign in now.';
  } catch (e) {
    errorMsg.value = e.message;
  } finally {
    submitting.value = false;
  }
}

async function continueWithGoogle() {
  clearAlerts();
  pulseOrb();
  try {
    const res = await fetch('/api/oauth/google/url');
    const data = await res.json();
    if (!res.ok || !data.url) {
      errorMsg.value = data.error || 'Google OAuth is not configured on this server yet. Please use Email & Password.';
      return;
    }
    window.location.href = data.url;
  } catch {
    errorMsg.value = 'Could not reach OAuth endpoint. Please sign in with Email & Password.';
  }
}
</script>
