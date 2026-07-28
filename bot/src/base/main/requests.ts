import Express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import cors from "cors";
import dotenv from "dotenv";
import { ObjectId } from "mongodb";

dotenv.config();

const app = Express();
app.use(Express.json());
app.use(cors());
app.listen(process.env.API_PORT);

export default function Requests(dbProcess: any) {
    app.post("/web/login", async (req, res) => {
        const { telegramId, pass } = req.body;
        
        const user = await dbProcess.ShowOneUser(parseInt(telegramId));

        if (user){
            if (await bcrypt.compare(pass, user.web_p)){
                const token = jwt.sign(
                    { id: user.id },
                    process.env.JWT_SECRET!,
                    { expiresIn: "24h" }
                );

                return res.send({
                    status: "success",
                    role: user.role,
                    token,
                });
            }
            else return res.send({ message: "Wrong password" });
        }
        else return res.send({ message: "User not found" });
    });

    app.get("/web/verify", async (req, res) => {
        const token = req.headers.authorization?.split(" ")[1];
        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: "Invalid token" });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                const user = await dbProcess.ShowOneUser(decoded.id);
                return res.send({ status: "success", role: user.role });
            });
        }
    });

    app.get("/web/getme", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1];
        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: "Invalid token" });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                const user = await dbProcess.ShowOneUser(decoded.id);
                return res.send({ status: "success", role: user.role, name: user.name});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });

    app.get("/web/getlessonsgraph", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1];
        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: "Invalid token" });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                const lessons = await dbProcess.CountLessons();
                return res.send({ status: "success", trial: lessons.trial, classic: lessons.classic, clubs: lessons.club});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });

    app.get("/web/getrolesgraph", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1];
        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: "Invalid token" });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                const roles = await dbProcess.CountUserRoles();
                return res.send({ status: "success", admin: roles.admin, teacher: roles.teacher, student: roles.student, guest: roles.guest, supporter: roles.supporter});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });

    app.get("/web/getdetaskgraph", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1];
        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: "Invalid token" });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                const count = await dbProcess.CountDeTaskAndSupportChannel();
                return res.send({ status: "success", deTask: count.countDe, support: count.countSupport});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });

    app.get("/web/getallstudents", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1];
        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: "Invalid token" });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                const users = await dbProcess.GetAllStundetsAndGuests();
                return res.send({ status: "success", users: users});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });

    app.get("/web/getuser", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1],
            id = req.query.id as string;
        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: "Invalid token" });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                if (!id) return res.send({ status: "failed", message: "Invalid user id" });
                const user = await dbProcess.ShowOneUser(parseInt(id));
                return res.send({ status: "success", user: user});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });

    app.get("/web/getallteachers", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1];
        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: "Invalid token" });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                const users = await dbProcess.GetAllTeachers();
                return res.send({ status: "success", user: users});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });

    app.get("/web/getallusers", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1];
        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: "Invalid token" });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                const users = await dbProcess.ShowAllUsers();
                return res.send({ status: "success", user: users});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });

    app.get("/web/getuserbyfind", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1],
            find = req.query.find as string;

        console.log(find);
        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: "Invalid token" });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                if (!find) return res.send({ status: "failed", message: "Invalid user data to find" });
                const user = await dbProcess.FindUser(find);
                return res.send({ status: "success", user: user});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });

    app.post("/web/changerole", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1],
            id = req.body.id,
            role = req.body.role;

        console.log(token, id, role);

        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: err });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                if (!id) return res.send({ status: "failed", message: "Invalid user id" });
                if (!role) return res.send({ status: "failed", message: "Invalid user role" });
                const user = await dbProcess.ChangeUserRole(parseInt(id), role);
                return res.send({ status: "success", user: user});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });

    app.post("/web/changename", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1],
            name = req.body.name,
            oid = req.body.oid;

        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: err });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                if (!name) return res.send({ status: "failed", message: "Invalid user name" });
                if (!oid) return res.send({ status: "failed", message: "Invalid user id" });
                const _user = await dbProcess.ShowOneUser(parseInt(oid));
                const user = await dbProcess.ChangeUserName(new ObjectId(_user._id), name);
                return res.send({ status: "success", user: user});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });

    app.post("/web/trialteacher", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1],
            idTeacher = req.body.idTeacher,
            idStudent = req.body.idStudent;

        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: "Invalid token" });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                if (!idTeacher) return res.send({ status: "failed", message: "Invalid user id" });
                if (!idStudent) return res.send({ status: "failed", message: "Invalid user id" });
                const transferToTrial = await dbProcess.UsersOperationWithGuest(parseInt(idStudent), parseInt(idTeacher), "miro.app", 0, "trial_teacher");
                return res.send({ status: "success", user: transferToTrial});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });

    app.post("/web/transfertoteacher", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1],
            idTeacher = req.body.idTeacher,
            idStudent = req.body.idStudent;

        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: "Invalid token" });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                if (!idTeacher) return res.send({ status: "failed", message: "Invalid user id" });
                if (!idStudent) return res.send({ status: "failed", message: "Invalid user id" });
                const transferToTeacher = await dbProcess.UsersOperationWithGuest(idStudent, idTeacher, "miro.app", 0, "just_teacher");
                return res.send({ status: "success", user: transferToTeacher});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });

    app.post("/web/changebalance", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1],
            id = req.body.id,
            balance = req.body.balance;

        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: "Invalid token" });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                if (!id) return res.send({ status: "failed", message: "Invalid user id" });
                if (!balance) return res.send({ status: "failed", message: "Invalid user balance" });
                const user = await dbProcess.IndividualChangeUserData(parseInt(id), 'individual_count', parseInt(balance));
                return res.send({ status: "success", user: user});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });

    app.post("/web/transfertoanotherteacher", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1],
            teacherName = req.body.teacherName,
            idStudent = req.body.idStudent;

        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: "Invalid token" });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                if (!teacherName) return res.send({ status: "failed", message: "Invalid user id" });
                if (!idStudent) return res.send({ status: "failed", message: "Invalid user id" });
                const user = await dbProcess.IndividualChangeUserData(parseInt(idStudent), 'translate_to_another_teacher', teacherName);
                return res.send({ status: "success", user: user});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });

    app.post("/web/deletestudent", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1],
            id = req.body.id;

        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: "Invalid token" });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                if (!id) return res.send({ status: "failed", message: "Invalid user id" });
                const user = await dbProcess.IndividualChangeUserData(parseInt(id), 'delete_student', '');
                return res.send({ status: "success", user: user});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });

    app.post("/web/teachersstudents", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1],
            id = req.body.id;

        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: "Invalid token" });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                if (!id) return res.send({ status: "failed", message: "Invalid user id" });
                const teachers_students = await dbProcess.GetTeacherStudents(parseInt(id));
                const users = await Promise.all(teachers_students.map(async (item: any) => {
                    return await dbProcess.ShowOneUser(item);
                }));
                return res.send({ status: "success", users: users});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });

    app.post("/web/teacherstrialstudents", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1],
            id = req.body.id;

        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: "Invalid token" });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                if (!id) return res.send({ status: "failed", message: "Invalid user id" });
                const teachers_students = await dbProcess.GetTeachersTrialsStudents(parseInt(id));
                const users = await Promise.all(teachers_students.map(async (item: any) => {
                    return await dbProcess.ShowOneUser(item);
                }));
                return res.send({ status: "success", users: users});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });

    app.post("/web/deleteteacher", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1],
            id = req.body.id;

        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: "Invalid token" });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                if (!id) return res.send({ status: "failed", message: "Invalid user id" });
                const user = await dbProcess.DeleteTeacherFromPost(parseInt(id));
                return res.send({ status: "success", user: user});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });

    app.post("/web/editlink", async(req, res) => {
        const token = req.headers.authorization?.split(" ")[1],
            id = req.body.id,
            link = req.body.link;

        if (token) {
            jwt.verify(token, process.env.JWT_SECRET!, async (err, decoded: any) => {
                if (err) return res.send({ status: "failed", message: "Invalid token" });
                if (!decoded) return res.send({ status: "failed", message: "Invalid token" });
                if (!id) return res.send({ status: "failed", message: "Invalid user id" });
                if (!link) return res.send({ status: "failed", message: "Invalid link" });
                const user = await dbProcess.IndividualChangeUserData(parseInt(id), 'miro_link', link);
                return res.send({ status: "success", user: user});
            });
        }
        else return res.send({ status: "failed", message: "Invalid token" });
    });
}