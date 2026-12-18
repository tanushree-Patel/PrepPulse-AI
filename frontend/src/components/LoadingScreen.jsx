const LoadingScreen = ({ text }) => {
  return (
    <main className='loading-screen'>
      <div className='loading-spinner' aria-hidden='true' />
      {text && <p className='loading-text'>{text}</p>}
    </main>
  )
}

export default LoadingScreen
