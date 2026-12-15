import App from './App.vue'
import {createApp} from 'vue'
import {createPinia} from 'pinia'
import vuetify from '../../utils/plugins/vuetify'

const pinia = createPinia()
const app = createApp(App)

app.use(vuetify)
app.use(pinia)
app.mount('#app')
