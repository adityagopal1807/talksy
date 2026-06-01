const formatMessage = (sender, text) => {
  return {
    sender,
    text,
    time: new Date().toLocaleTimeString(),
  };
};

module.exports = formatMessage;