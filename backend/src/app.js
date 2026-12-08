const express=require('express')
const cookieParser=require('cookie-parser')
const cors=require('cors')
const app=express()


app.use(express.json())
app.use(cookieParser())
const config = require('./config/config')
app.use(cors({
    origin: config.FRONTEND_URL,
    credentials: true
}))

/*require all routes here */
const authRouter=require('./routes/auth.routes')
const interviewRouter=require('./routes/interview.routes')

/* using all the routes here */
app.use('/api/auth',authRouter)
app.use('/api/interview',interviewRouter)


module.exports=app;