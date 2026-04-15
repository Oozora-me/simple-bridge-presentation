import 'primeicons/primeicons.css'
import 'tailwindcss'
import 'tailwindcss-primeui'
import './style.css'

import { createApp } from 'vue'
import App from './App.vue'
import PrimeVue from 'primevue/config'
import Theme from '@primeuix/themes/material'

createApp(App)
  .use(
    PrimeVue,
    { theme: { preset: Theme } }
  )
  .mount('#app')
