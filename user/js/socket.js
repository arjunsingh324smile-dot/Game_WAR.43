const connectUserSocket = () => {
  const token = localStorage.getItem('gameHubToken');
  return io({ auth: { token } });
};

window.connectUserSocket = connectUserSocket;
