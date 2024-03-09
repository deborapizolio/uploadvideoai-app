import axios from 'axios';

//Conectar front com back end
export const api = axios.create({
    baseURL: 'http://localhost:3333'
});
