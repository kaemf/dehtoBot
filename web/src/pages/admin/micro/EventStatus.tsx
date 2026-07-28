import '../../../assets/event.css';
import failedImg from '../../../assets/sources/failed.png';
import successImg from '../../../assets/sources/success.png';

export const callFailedStatus = () => {
    const failedStatus = document.querySelector('.failed-event-status-container');
    if (failedStatus) failedStatus.classList.add('active');

    setTimeout(() => {
        if (failedStatus) failedStatus.classList.remove('active');
    }, 3000);
}

export const callSuccessStatus = () => {
    const successStatus = document.querySelector('.success-event-status-container');
    if (successStatus) successStatus.classList.add('active');

    setTimeout(() => {
        if (successStatus) successStatus.classList.remove('active');
    }, 3000);
}

export default function EventStatus({ title, description }: { title: string, description: string }) {
    return (
        <>
            <div className="failed-event-status-container">
                <div className="title-with-status">
                    <img src={failedImg} alt="" className="status-img" />
                    <div className="title">{title}</div>
                </div>
                <div className="description">{description}</div>
            </div>

            <div className="success-event-status-container">
                <div className="title-with-status">
                    <img src={successImg} alt="" className="status-img" />
                    <div className="title">{title}</div>
                </div>
                <div className="description">{description}</div>
            </div>
        </>
    )
}