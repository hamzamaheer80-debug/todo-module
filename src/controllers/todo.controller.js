const Todo = require('../models/Todo');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const sendResponse = require('../utils/response');
const { paginate, pageMeta, escapeRegex } = require('../utils/pagination');

async function findUserTodo(id, userId) {
  const todo = await Todo.findOne({ _id: id, user: userId });
  if (!todo) throw new ApiError(404, 'Todo not found');
  return todo;
}

exports.createTodo = asyncHandler(async (req, res) => {
  const todo = await Todo.create({ ...req.body, user: req.user._id });
  sendResponse(res, 201, 'Todo created', { todo });
});

exports.getTodos = asyncHandler(async (req, res) => {
  const { status, search, sortBy, order } = req.query;
  const pagination = paginate(req.query);

  const filter = { user: req.user._id };
  if (status) filter.status = status;
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const [todos, total] = await Promise.all([
    Todo.find(filter)
      .sort({ [sortBy]: order === 'asc' ? 1 : -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    Todo.countDocuments(filter),
  ]);

  sendResponse(res, 200, 'Todos fetched', { todos }, pageMeta(pagination, total));
});

exports.getTodoById = asyncHandler(async (req, res) => {
  const todo = await findUserTodo(req.params.id, req.user._id);
  sendResponse(res, 200, 'Todo fetched', { todo });
});

exports.updateTodo = asyncHandler(async (req, res) => {
  const todo = await findUserTodo(req.params.id, req.user._id);
  Object.assign(todo, req.body);
  await todo.save();
  sendResponse(res, 200, 'Todo updated', { todo });
});

exports.deleteTodo = asyncHandler(async (req, res) => {
  const todo = await findUserTodo(req.params.id, req.user._id);
  await todo.deleteOne();
  sendResponse(res, 200, 'Todo deleted');
});
