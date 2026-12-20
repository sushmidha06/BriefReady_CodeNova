<template>
  <div
    class="min-h-screen bg-[#030407] text-[#F5F7FF] relative overflow-hidden flex flex-col justify-between"
    style="background-image: linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px); background-size: 72px 72px;"
  >
    <!-- Ambient Cobalt & Light Lime Glows -->
    <div
      class="pointer-events-none absolute -top-32 left-1/4 w-[520px] h-[520px] rounded-full bg-[#1558C9]/25 blur-[150px]"
    ></div>
    <div
      class="pointer-events-none absolute -bottom-32 right-1/4 w-[460px] h-[460px] rounded-full bg-[#BFE268]/12 blur-[150px]"
    ></div>

    <!-- Top Navigation Bar -->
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
            <div class="text-[10px] font-mono-code tracking-[0.18em] text-[#7D8FB8] uppercase">Account Access</div>
          </div>
        </button>

        <div class="flex items-center gap-2.5">
          <button
            type="button"
            @click="$emit('close')"
            class="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/15 bg-white/[0.03] text-xs font-medium text-[#DCE7FF] hover:border-[#BFE268] hover:text-[#BFE268] transition-colors"
          >
            <ArrowLeft class="w-3.5 h-3.5" />
            Back to Main Page
          </button>
        </div>
      </div>
    </header>

    <!-- Center 3D Glassy Flip Card Stage -->
    <main class="relative z-10 flex-1 flex items-center justify-center px-4 py-10">
      <div class="w-full max-w-[460px] relative" style="perspective: 1600px;">
        <!-- Decorative 3D Corner Frame Accents (Cobalt & Light Lime matching Glassy Login v3) -->
        <div
          class="pointer-events-none absolute -top-3 -left-3 w-14 h-14 border-t-2 border-l-2 border-[#4B8BFF]/80 rounded-tl-3xl z-20"
        ></div>
        <div
          class="pointer-events-none absolute -top-3 -right-3 w-14 h-14 border-t-2 border-r-2 border-[#BFE268]/80 rounded-tr-3xl z-20"
        ></div>
        <div
          class="pointer-events-none absolute -bottom-3 -left-3 w-14 h-14 border-b-2 border-l-2 border-[#BFE268]/80 rounded-bl-3xl z-20"
        ></div>
        <div
          class="pointer-events-none absolute -bottom-3 -right-3 w-14 h-14 border-b-2 border-r-2 border-[#4B8BFF]/80 rounded-br-3xl z-20"
        ></div>

        <!-- Subtle Diagonal Glass Highlight Triangles -->
        <div
          class="pointer-events-none absolute -top-1.5 right-6 w-12 h-3 bg-gradient-to-r from-[#1558C9] to-[#BFE268] rounded-full opacity-75 blur-[1px] z-20"
        ></div>
        <div
          class="pointer-events-none absolute -bottom-1.5 left-6 w-12 h-3 bg-gradient-to-r from-[#BFE268] to-[#1558C9] rounded-full opacity-75 blur-[1px] z-20"
        ></div>

        <!-- Rotating 3D Flip Container -->
        <div
          class="relative w-full min-h-[545px] transition-transform duration-700"
          :style="{
            transformStyle: 'preserve-3d',
            transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
            transform: isSignUp ? 'rotateY(180deg)' : 'rotateY(0deg)'
          }"
        >
          <!-- FRONT FACE: SIGN IN ("Welcome Back") -->
          <section
            aria-label="Sign In Form"
            class="absolute inset-0 rounded-[28px] border border-white/15 bg-gradient-to-br from-[#0D1426]/85 via-[#070B16]/90 to-[#03050C]/95 backdrop-blur-2xl shadow-[0_30px_80px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.1)] p-7 sm:p-8 flex flex-col justify-between"
            :class="isSignUp ? 'pointer-events-none' : ''"
            style="backface-visibility: hidden;"
          >
            <div class="space-y-5">
              <div>
                <h1 class="text-2xl sm:text-3xl font-grotesk font-bold text-white tracking-tight">
                  Welcome <span class="text-[#BFE268]">Back</span>
                </h1>
                <p class="text-xs text-[#93A0C0] mt-1">
                  {{ forgotMode ? 'Reset your BriefReady password cleanly.' : 'Enter your credentials to access your BriefReady workspace.' }}
                </p>
              </div>

              <div v-if="errorMsg && !isSignUp" role="alert" class="p-3 rounded-xl bg-[#FF4D6D]/15 border border-[#FF4D6D]/45 text-xs text-[#FFB3C0]">
                {{ errorMsg }}
              </div>
              <div v-if="infoMsg && !isSignUp" class="p-3 rounded-xl bg-[#BFE268]/12 border border-[#BFE268]/45 text-xs text-[#DFEEB3]">
                {{ infoMsg }}
              </div>

              <!-- Standard Sign In Form -->
              <form v-if="!forgotMode" @submit.prevent="submitLogin" class="space-y-4">
                <div>
                  <label for="login-email" class="block text-[11px] font-medium text-[#B8C7E8] mb-1.5">
                    Email Address
                  </label>
                  <div class="relative">
                    <Mail class="w-4 h-4 text-[#7D8FB8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-email"
                      name="email"
                      v-model="loginForm.email"
                      type="email"
                      required
                      autocomplete="email"
                      placeholder="name@domain.com"
                      class="w-full rounded-xl bg-[#030407]/85 border border-white/15 pl-10 pr-4 py-2.5 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268] transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label for="login-password" class="block text-[11px] font-medium text-[#B8C7E8] mb-1.5">
                    Password
                  </label>
                  <div class="relative">
                    <Lock class="w-4 h-4 text-[#7D8FB8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-password"
                      name="password"
                      v-model="loginForm.password"
                      :type="showPassword ? 'text' : 'password'"
                      required
                      autocomplete="current-password"
                      placeholder="••••••••"
                      class="w-full rounded-xl bg-[#030407]/85 border border-white/15 pl-10 pr-10 py-2.5 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268] transition-colors"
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
                    <input
                      id="login-remember"
                      v-model="loginForm.rememberMe"
                      type="checkbox"
                      class="accent-[#BFE268] rounded"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    @click="forgotMode = true; clearAlerts()"
                    class="text-[#93B8FF] hover:text-[#BFE268] transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  :disabled="submitting"
                  class="lime-btn w-full py-3 rounded-xl text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {{ submitting ? 'Signing In...' : 'Sign In' }}
                  <ArrowRight class="w-4 h-4" />
                </button>
              </form>

              <!-- Forgot Password Reset Form -->
              <form v-else @submit.prevent="submitReset" class="space-y-4">
                <div>
                  <label for="reset-email" class="block text-[11px] font-medium text-[#B8C7E8] mb-1.5">
                    Registered Email Address
                  </label>
                  <input
                    id="reset-email"
                    v-model="resetForm.email"
                    type="email"
                    required
                    placeholder="name@domain.com"
                    class="w-full rounded-xl bg-[#030407]/85 border border-white/15 px-4 py-2.5 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268]"
                  />
                </div>
                <div>
                  <label for="reset-password" class="block text-[11px] font-medium text-[#B8C7E8] mb-1.5">
                    New Password (min 6 chars)
                  </label>
                  <input
                    id="reset-password"
                    v-model="resetForm.newPassword"
                    type="password"
                    minlength="6"
                    required
                    placeholder="••••••••"
                    class="w-full rounded-xl bg-[#030407]/85 border border-white/15 px-4 py-2.5 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268]"
                  />
                </div>
                <div class="flex gap-2">
                  <button
                    type="button"
                    @click="forgotMode = false; clearAlerts()"
                    class="flex-1 py-2.5 rounded-xl border border-white/15 text-xs text-[#B8C7E8]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    :disabled="submitting"
                    class="flex-1 lime-btn py-2.5 rounded-xl text-xs font-bold uppercase"
                  >
                    Update Password
                  </button>
                </div>
              </form>

              <!-- Divider + Google OAuth -->
              <div class="space-y-3 pt-1">
                <div class="flex items-center gap-3 text-[10px] font-mono-code uppercase tracking-widest text-[#6F7EA6]">
                  <span class="h-[1px] flex-1 bg-white/10"></span>
                  <span>Or continue with</span>
                  <span class="h-[1px] flex-1 bg-white/10"></span>
                </div>

                <button
                  type="button"
                  @click="continueWithGoogle"
                  class="w-full py-2.5 rounded-xl border border-white/15 bg-[#030407]/70 hover:border-[#4B8BFF] text-xs font-medium text-white flex items-center justify-center gap-2 transition-colors"
                >
                  <span class="w-4 h-4 rounded-full bg-white text-[#030407] font-bold text-[10px] flex items-center justify-center">G</span>
                  Continue with Google
                </button>
              </div>
            </div>

            <div class="pt-4 text-center text-xs text-[#93A0C0] border-t border-white/10">
              Don't have an account?
              <button
                type="button"
                @click="flipTo('signup')"
                class="text-[#BFE268] font-semibold hover:underline ml-1"
              >
                Sign up
              </button>
            </div>
          </section>

          <!-- BACK FACE: CREATE ACCOUNT (Flipped 180deg) -->
          <section
            aria-label="Create Account Form"
            class="absolute inset-0 rounded-[28px] border border-[#1558C9]/45 bg-gradient-to-br from-[#0D1426]/85 via-[#070B16]/90 to-[#03050C]/95 backdrop-blur-2xl shadow-[0_30px_80px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.1)] p-7 sm:p-8 flex flex-col justify-between"
            :class="!isSignUp ? 'pointer-events-none' : ''"
            style="backface-visibility: hidden; transform: rotateY(180deg);"
          >
            <div class="space-y-4">
              <div>
                <h2 class="text-2xl sm:text-3xl font-grotesk font-bold text-white tracking-tight">
                  Create <span class="text-[#4B8BFF]">Account</span>
                </h2>
                <p class="text-xs text-[#93A0C0] mt-1">
                  Join BriefReady to save your projects and workspace securely.
                </p>
              </div>

              <div v-if="errorMsg && isSignUp" role="alert" class="p-3 rounded-xl bg-[#FF4D6D]/15 border border-[#FF4D6D]/45 text-xs text-[#FFB3C0]">
                {{ errorMsg }}
              </div>

              <form @submit.prevent="submitSignup" class="space-y-3.5">
                <div>
                  <label for="signup-name" class="block text-[11px] font-medium text-[#B8C7E8] mb-1">
                    Full Name
                  </label>
                  <div class="relative">
                    <User class="w-4 h-4 text-[#7D8FB8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="signup-name"
                      name="fullName"
                      v-model="signupForm.fullName"
                      type="text"
                      required
                      autocomplete="name"
                      placeholder="Alex Mercer"
                      class="w-full rounded-xl bg-[#030407]/85 border border-white/15 pl-10 pr-4 py-2 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268]"
                    />
                  </div>
                </div>

                <div>
                  <label for="signup-email" class="block text-[11px] font-medium text-[#B8C7E8] mb-1">
                    Email Address
                  </label>
                  <div class="relative">
                    <Mail class="w-4 h-4 text-[#7D8FB8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="signup-email"
                      name="email"
                      v-model="signupForm.email"
                      type="email"
                      required
                      autocomplete="email"
                      placeholder="name@domain.com"
                      class="w-full rounded-xl bg-[#030407]/85 border border-white/15 pl-10 pr-4 py-2 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268]"
                    />
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label for="signup-password" class="block text-[11px] font-medium text-[#B8C7E8] mb-1">
                      Password
                    </label>
                    <input
                      id="signup-password"
                      name="password"
                      v-model="signupForm.password"
                      :type="showPassword ? 'text' : 'password'"
                      minlength="6"
                      required
                      autocomplete="new-password"
                      placeholder="••••••••"
                      class="w-full rounded-xl bg-[#030407]/85 border border-white/15 px-3.5 py-2 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268]"
                    />
                  </div>

                  <div>
                    <label for="signup-confirm" class="block text-[11px] font-medium text-[#B8C7E8] mb-1">
                      Confirm Password
                    </label>
                    <input
                      id="signup-confirm"
                      name="confirmPassword"
                      v-model="signupForm.confirmPassword"
                      :type="showPassword ? 'text' : 'password'"
                      minlength="6"
                      required
                      autocomplete="new-password"
                      placeholder="••••••••"
                      class="w-full rounded-xl bg-[#030407]/85 border border-white/15 px-3.5 py-2 text-sm text-white placeholder-[#5B6B92] focus:outline-none focus:border-[#BFE268]"
                    />
                  </div>
                </div>

                <label class="inline-flex items-center gap-2 text-xs text-[#B8C7E8] cursor-pointer">
                  <input
                    id="signup-terms"
                    v-model="signupForm.agreedTerms"
                    type="checkbox"
                    class="accent-[#BFE268] rounded"
                  />
                  I agree to the Terms &amp; Privacy Policy
                </label>

                <button
                  type="submit"
                  :disabled="submitting"
                  class="w-full py-2.5 rounded-xl text-xs font-bold uppercase tracking-[0.16em] bg-[#1558C9] hover:bg-[#1e66de] text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50 shadow-[0_8px_24px_rgba(21,88,201,0.35)]"
                >
                  {{ submitting ? 'Creating...' : 'Create Account' }}
                  <ArrowRight class="w-4 h-4" />
                </button>
              </form>

              <div class="space-y-2.5">
                <div class="flex items-center gap-3 text-[10px] font-mono-code uppercase tracking-widest text-[#6F7EA6]">
                  <span class="h-[1px] flex-1 bg-white/10"></span>
                  <span>Or continue with</span>
                  <span class="h-[1px] flex-1 bg-white/10"></span>
                </div>

                <button
                  type="button"
                  @click="continueWithGoogle"
                  class="w-full py-2 rounded-xl border border-white/15 bg-[#030407]/70 hover:border-[#BFE268] text-xs font-medium text-white flex items-center justify-center gap-2 transition-colors"
                >
                  <span class="w-4 h-4 rounded-full bg-white text-[#030407] font-bold text-[10px] flex items-center justify-center">G</span>
                  Continue with Google
                </button>
              </div>
            </div>

            <div class="pt-3 text-center text-xs text-[#93A0C0] border-t border-white/10">
              Already have an account?
              <button
                type="button"
                @click="flipTo('login')"
                class="text-[#BFE268] font-semibold hover:underline ml-1"
              >
                Sign in
              </button>
            </div>
          </section>
        </div>
      </div>
    </main>

    <footer class="relative z-10 text-center py-4 text-[11px] text-[#7D8FB8]">
      Optional workspace sign-in • Core brief analysis remains accessible with or without an account
    </footer>
  </div>
</template>

<script setup>
import { reactive, ref, watch } from 'vue';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-vue-next';
import { useWorkspaceStore } from '@/stores/workspaceStore';

const props = defineProps({
  initialMode: { type: String, default: 'login' }
});

const emit = defineEmits(['close', 'authenticated']);

const ws = useWorkspaceStore();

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

function clearAlerts() {
  errorMsg.value = '';
  infoMsg.value = '';
}

function flipTo(mode) {
  isSignUp.value = mode === 'signup';
  forgotMode.value = false;
  clearAlerts();
}

async function submitLogin() {
  clearAlerts();
  submitting.value = true;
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
