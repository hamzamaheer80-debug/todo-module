const router = require('express').Router();
const validate = require('../middlewares/validate');
const { protect } = require('../middlewares/auth');
const schema = require('../validations/todo.validation');
const todo = require('../controllers/todo.controller');

router.use(protect);

router.route('/')
  .post(validate(schema.create), todo.createTodo)
  .get(validate(schema.list), todo.getTodos);

router.route('/:id')
  .get(validate(schema.byId), todo.getTodoById)
  .patch(validate(schema.update), todo.updateTodo)
  .put(validate(schema.update), todo.updateTodo)
  .delete(validate(schema.byId), todo.deleteTodo);

module.exports = router;
