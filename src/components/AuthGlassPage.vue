<template>
  <div class="min-h-screen bg-[#030407] text-[#F5F7FF] relative overflow-hidden flex flex-col justify-between">
    <!-- Atmospheric Deep Cobalt & Midnight Radial Gradient Backdrop (matching reference glow) -->
    <div
      class="pointer-events-none absolute inset-0"
      style="background: radial-gradient(circle at 52% 48%, rgba(21, 88, 201, 0.28) 0%, rgba(12, 24, 64, 0.35) 38%, #030407 78%);"
    ></div>
    <div
      class="pointer-events-none absolute -bottom-24 left-[-8%] w-[520px] h-[520px] rounded-full bg-[#1558C9]/30 blur-[150px]"
    ></div>
    <div
      class="pointer-events-none absolute top-[12%] right-[14%] w-[360px] h-[360px] rounded-full bg-[#BFE268]/10 blur-[140px]"
    ></div>

    <!-- Ultra-Minimal Top Navigation Bar -->
    <header class="relative z-20 w-full max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
      <button
        type="button"
        @click="$emit('close')"
        class="flex items-center gap-2.5 text-sm font-grotesk font-semibold tracking-tight text-white hover:text-[#BFE268] transition-colors"
      >
        <span class="w-2 h-2 rounded-sm bg-[#BFE268] rotate-45 block"></span>
        BriefReady
      </button>

      <nav class="flex items-center gap-6 sm:gap-8 text-xs text-[#B8C7E8]">
        <button type="button" @click="$emit('close')" class="hover:text-white transition-colors">
          Home
        </button>
        <button type="button" @click="$emit('guest')" class="hover:text-white transition-colors">
          Analyze
        </button>
        <button type="button" @click="flipMode('login')" class="hover:text-[#BFE268] transition-colors">
          Log in
        </button>
        <button type="button" @click="flipMode('signup')" class="hover:text-[#BFE268] transition-colors">
          Sign up
        </button>
      </nav>
    </header>

    <!-- Main 3-Part Hero Composition: Left Minimal Form | Center 3D Liquid Sculpture | Bottom-Right Blurb -->
    <main class="relative z-10 flex-1 flex items-center w-full max-w-7xl mx-auto px-6 py-6 lg:py-8">
      <div class="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <!-- LEFT: Borderless Atmospheric Form -->
        <div class="lg:col-span-4 max-w-sm w-full mx-auto lg:mx-0">
          <transition
            mode="out-in"
            enter-active-class="transition duration-300 ease-out"
            enter-from-class="opacity-0 translate-y-2"
            enter-to-class="opacity-100 translate-y-0"
            leave-active-class="transition duration-200 ease-in"
            leave-from-class="opacity-100 translate-y-0"
            leave-to-class="opacity-0 -translate-y-2"
          >
            <!-- FORGOT PASSWORD -->
            <div v-if="forgotMode" key="reset" class="space-y-5">
              <div class="text-center space-y-1">
                <h1 class="text-2xl sm:text-3xl font-grotesk font-semibold text-white">
                  Reset password
                </h1>
                <p class="text-xs text-[#93A0C0]">
                  Enter your email to set a new password
                </p>
              </div>

              <div v-if="errorMsg" role="alert" class="p-2.5 rounded-lg bg-[#FF4D6D]/15 border border-[#FF4D6D]/45 text-xs text-[#FFB3C0]">
                {{ errorMsg }}
              </div>

              <form @submit.prevent="submitReset" class="space-y-3">
                <input
                  id="reset-email"
                  v-model="resetForm.email"
                  type="email"
                  required
                  placeholder="email"
                  class="w-full rounded-lg bg-white/[0.04] border border-white/25 px-3.5 py-2.5 text-sm text-white placeholder-[#8B9BBF] focus:outline-none focus:border-[#BFE268] transition-colors"
                />
                <input
                  id="reset-password"
                  v-model="resetForm.newPassword"
                  type="password"
                  minlength="6"
                  required
                  placeholder="new password"
                  class="w-full rounded-lg bg-white/[0.04] border border-white/25 px-3.5 py-2.5 text-sm text-white placeholder-[#8B9BBF] focus:outline-none focus:border-[#BFE268] transition-colors"
                />
                <button
                  type="submit"
                  :disabled="submitting"
                  class="w-full py-2.5 rounded-lg bg-[#BFE268] hover:bg-[#CEE985] text-[#030407] text-xs font-bold transition-colors disabled:opacity-50"
                >
                  {{ submitting ? 'Updating...' : 'Update password' }}
                </button>
              </form>

              <div class="text-center">
                <button
                  type="button"
                  @click="forgotMode = false; clearAlerts()"
                  class="px-3 py-1 rounded border border-white/25 text-xs text-[#DCE7FF] hover:border-[#BFE268]"
                >
                  Back to Log in
                </button>
              </div>
            </div>

            <!-- SIGN UP ACCOUNT -->
            <div v-else-if="isSignUp" key="signup" class="space-y-5">
              <div class="text-center space-y-1">
                <h1 class="text-2xl sm:text-3xl font-grotesk font-semibold text-white">
                  Sign up account
                </h1>
                <p class="text-xs text-[#93A0C0]">
                  Enter your personal data to create your account
                </p>
              </div>

              <!-- Social Icon Row -->
              <div class="flex items-center justify-center gap-3">
                <button
                  type="button"
                  @click="continueWithGoogle"
                  title="Continue with Google"
                  class="w-10 h-10 rounded-lg border border-white/25 bg-white/[0.04] hover:border-[#BFE268] flex items-center justify-center text-sm font-bold text-white transition-colors"
                >
                  G
                </button>
                <button
                  type="button"
                  @click="$emit('guest')"
                  title="Continue as Guest without account"
                  class="w-10 h-10 rounded-lg border border-white/25 bg-white/[0.04] hover:border-[#4B8BFF] flex items-center justify-center text-[#DCE7FF] transition-colors"
                >
                  <Sparkles class="w-4 h-4 text-[#BFE268]" />
                </button>
              </div>

              <div class="flex items-center gap-3 text-[11px] text-[#7D8FB8]">
                <span class="h-[1px] flex-1 bg-white/15"></span>
                <span>or</span>
                <span class="h-[1px] flex-1 bg-white/15"></span>
              </div>

              <div v-if="errorMsg" role="alert" class="p-2.5 rounded-lg bg-[#FF4D6D]/15 border border-[#FF4D6D]/45 text-xs text-[#FFB3C0]">
                {{ errorMsg }}
              </div>

              <form @submit.prevent="submitSignup" class="space-y-3">
                <input
                  id="signup-email"
                  name="email"
                  v-model="signupForm.email"
                  @focus="pulseSculpture()"
                  type="email"
                  required
                  autocomplete="email"
                  placeholder="email"
                  class="w-full rounded-lg bg-white/[0.04] border border-white/25 px-3.5 py-2.5 text-sm text-white placeholder-[#8B9BBF] focus:outline-none focus:border-[#BFE268] transition-colors"
                />
                <input
                  id="signup-name"
                  name="fullName"
                  v-model="signupForm.fullName"
                  @focus="pulseSculpture()"
                  type="text"
                  required
                  autocomplete="name"
                  placeholder="name"
                  class="w-full rounded-lg bg-white/[0.04] border border-white/25 px-3.5 py-2.5 text-sm text-white placeholder-[#8B9BBF] focus:outline-none focus:border-[#BFE268] transition-colors"
                />
                <div class="relative">
                  <input
                    id="signup-password"
                    name="password"
                    v-model="signupForm.password"
                    @focus="pulseSculpture()"
                    :type="showPassword ? 'text' : 'password'"
                    minlength="6"
                    required
                    autocomplete="new-password"
                    placeholder="password"
                    class="w-full rounded-lg bg-white/[0.04] border border-white/25 px-3.5 py-2.5 pr-10 text-sm text-white placeholder-[#8B9BBF] focus:outline-none focus:border-[#BFE268] transition-colors"
                  />
                  <button
                    type="button"
                    @click="showPassword = !showPassword"
                    class="p-1 text-[#7D8FB8] hover:text-white absolute right-2.5 top-1/2 -translate-y-1/2"
                    :aria-label="showPassword ? 'Hide password' : 'Show password'"
                  >
                    <EyeOff v-if="showPassword" class="w-4 h-4" />
                    <Eye v-else class="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="submit"
                  :disabled="submitting"
                  class="w-full mt-1 py-2.5 rounded-lg bg-[#BFE268] hover:bg-[#CEE985] text-[#030407] text-xs font-bold transition-all disabled:opacity-50"
                >
                  {{ submitting ? 'Creating...' : 'Sign up' }}
                </button>
              </form>

              <div class="flex items-center justify-center gap-2 pt-1 text-xs text-[#93A0C0]">
                <span>Already have an account?</span>
                <button
                  type="button"
                  @click="flipMode('login')"
                  class="px-3 py-1 rounded border border-white/30 text-white hover:border-[#BFE268] hover:text-[#BFE268] transition-colors"
                >
                  Log in
                </button>
              </div>
            </div>

            <!-- LOG IN ACCOUNT -->
            <div v-else key="login" class="space-y-5">
              <div class="text-center space-y-1">
                <h1 class="text-2xl sm:text-3xl font-grotesk font-semibold text-white">
                  Log in account
                </h1>
                <p class="text-xs text-[#93A0C0]">
                  Enter your credentials to access your workspace
                </p>
              </div>

              <!-- Social Icon Row -->
              <div class="flex items-center justify-center gap-3">
                <button
                  type="button"
                  @click="continueWithGoogle"
                  title="Continue with Google"
                  class="w-10 h-10 rounded-lg border border-white/25 bg-white/[0.04] hover:border-[#BFE268] flex items-center justify-center text-sm font-bold text-white transition-colors"
                >
                  G
                </button>
                <button
                  type="button"
                  @click="$emit('guest')"
                  title="Continue as Guest without account"
                  class="w-10 h-10 rounded-lg border border-white/25 bg-white/[0.04] hover:border-[#4B8BFF] flex items-center justify-center text-[#DCE7FF] transition-colors"
                >
                  <Sparkles class="w-4 h-4 text-[#BFE268]" />
                </button>
              </div>

              <div class="flex items-center gap-3 text-[11px] text-[#7D8FB8]">
                <span class="h-[1px] flex-1 bg-white/15"></span>
                <span>or</span>
                <span class="h-[1px] flex-1 bg-white/15"></span>
              </div>

              <div v-if="errorMsg" role="alert" class="p-2.5 rounded-lg bg-[#FF4D6D]/15 border border-[#FF4D6D]/45 text-xs text-[#FFB3C0]">
                {{ errorMsg }}
              </div>
              <div v-if="infoMsg" class="p-2.5 rounded-lg bg-[#BFE268]/12 border border-[#BFE268]/45 text-xs text-[#DFEEB3]">
                {{ infoMsg }}
              </div>

              <form @submit.prevent="submitLogin" class="space-y-3">
                <input
                  id="login-email"
                  name="email"
                  v-model="loginForm.email"
                  @focus="pulseSculpture()"
                  type="email"
                  required
                  autocomplete="email"
                  placeholder="email"
                  class="w-full rounded-lg bg-white/[0.04] border border-white/25 px-3.5 py-2.5 text-sm text-white placeholder-[#8B9BBF] focus:outline-none focus:border-[#BFE268] transition-colors"
                />
                <div class="relative">
                  <input
                    id="login-password"
                    name="password"
                    v-model="loginForm.password"
                    @focus="pulseSculpture()"
                    :type="showPassword ? 'text' : 'password'"
                    required
                    autocomplete="current-password"
                    placeholder="password"
                    class="w-full rounded-lg bg-white/[0.04] border border-white/25 px-3.5 py-2.5 pr-10 text-sm text-white placeholder-[#8B9BBF] focus:outline-none focus:border-[#BFE268] transition-colors"
                  />
                  <button
                    type="button"
                    @click="showPassword = !showPassword"
                    class="p-1 text-[#7D8FB8] hover:text-white absolute right-2.5 top-1/2 -translate-y-1/2"
                    :aria-label="showPassword ? 'Hide password' : 'Show password'"
                  >
                    <EyeOff v-if="showPassword" class="w-4 h-4" />
                    <Eye v-else class="w-4 h-4" />
                  </button>
                </div>

                <div class="flex items-center justify-between text-[11px] text-[#93A0C0] pt-0.5">
                  <label class="inline-flex items-center gap-1.5 cursor-pointer">
                    <input id="login-remember" v-model="loginForm.rememberMe" type="checkbox" class="accent-[#BFE268]" />
                    Remember me
                  </label>
                  <button type="button" @click="forgotMode = true; clearAlerts()" class="hover:text-[#BFE268]">
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  :disabled="submitting"
                  class="w-full py-2.5 rounded-lg bg-[#BFE268] hover:bg-[#CEE985] text-[#030407] text-xs font-bold transition-all disabled:opacity-50"
                >
                  {{ submitting ? 'Logging in...' : 'Log in' }}
                </button>
              </form>

              <div class="flex items-center justify-center gap-2 pt-1 text-xs text-[#93A0C0]">
                <span>Don't have an account?</span>
                <button
                  type="button"
                  @click="flipMode('signup')"
                  class="px-3 py-1 rounded border border-white/30 text-white hover:border-[#BFE268] hover:text-[#BFE268] transition-colors"
                >
                  Sign up
                </button>
              </div>
            </div>
          </transition>
        </div>

        <!-- CENTER: Glossy Animated Liquid-Metal 3D Sculpture -->
        <div class="lg:col-span-5 h-[360px] sm:h-[460px] lg:h-[520px] flex items-center justify-center">
          <AuthSculpture3D ref="sculptureRef" />
        </div>

        <!-- BOTTOM RIGHT: Minimal Editorial Description -->
        <div class="lg:col-span-3 lg:self-end lg:pb-10 text-left space-y-2">
          <p class="text-[11px] sm:text-xs text-[#A8B4D4] leading-relaxed">
            BriefReady is your workspace to turn messy client messages into clear, evidence-checked project briefs. Separate confirmed quotes from unclear wording and missing decisions—clarify faster, quote accurately, and build with confidence.
          </p>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { reactive, ref, watch } from 'vue';
import { Eye, EyeOff, Sparkles } from 'lucide-vue-next';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import AuthSculpture3D from './AuthSculpture3D.vue';

const props = defineProps({
  initialMode: { type: String, default: 'login' }
});

const emit = defineEmits(['close', 'guest', 'authenticated']);

const ws = useWorkspaceStore();
const sculptureRef = ref(null);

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
  password: ''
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

function pulseSculpture() {
  sculptureRef.value?.triggerRipple?.();
}

function clearAlerts() {
  errorMsg.value = '';
  infoMsg.value = '';
}

function flipMode(mode) {
  isSignUp.value = mode === 'signup';
  forgotMode.value = false;
  clearAlerts();
  pulseSculpture();
}

async function submitLogin() {
  clearAlerts();
  submitting.value = true;
  pulseSculpture();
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
  pulseSculpture();
  try {
    const user = await ws.signUp({
      fullName: signupForm.fullName,
      email: signupForm.email,
      password: signupForm.password,
      confirmPassword: signupForm.password,
      agreedTerms: true
    });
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
  pulseSculpture();
  try {
    const data = await ws.resetPassword(resetForm);
    forgotMode.value = false;
    infoMsg.value = data.message || 'Password updated. Log in now.';
  } catch (e) {
    errorMsg.value = e.message;
  } finally {
    submitting.value = false;
  }
}

async function continueWithGoogle() {
  clearAlerts();
  pulseSculpture();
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
