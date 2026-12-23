import { MongoClient } from 'mongodb';
let col;
if (process.env.MONGODB_URI) {
  const client = await new MongoClient(process.env.MONGODB_URI).connect();
  col = client.db('tutortest').collection('tests');
}
const mem = new Map(); // local fallback: data is lost on restart
export const get = async id => col ? col.findOne({ _id: id }) : mem.get(id);
export const list = async () => col ? col.find().toArray() : [...mem.values()];
export const save = async t => col ? col.replaceOne({ _id: t._id }, t, { upsert: true }) : mem.set(t._id, t);
export const addSubmission = async (id, s) => col
  ? col.updateOne({ _id: id }, { $push: { submissions: s } })
  : mem.get(id).submissions.push(s);
